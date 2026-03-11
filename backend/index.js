require("dotenv").config();
const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const bcrypt = require("bcryptjs");
const twilio = require("twilio");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const OTP_TTL_MINUTES = 5;

// Twilio Configuration - Use environment variables for security
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || "your_twilio_account_sid";
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || "your_twilio_auth_token";
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || "your_twilio_phone_number";

// Initialize Twilio client (only if credentials are configured)
let twilioClient = null;
if (TWILIO_ACCOUNT_SID !== "your_twilio_account_sid" && TWILIO_AUTH_TOKEN !== "your_twilio_auth_token") {
  twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
  console.log("Twilio client initialized for SMS OTP delivery");
}

// SQLite connection
const dbPath = path.join(__dirname, "parking.db");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.log("Error opening database:", err);
  } else {
    console.log("SQLite Connected:", dbPath);
  }
});

// Initialize database tables
const initDatabase = () => {
  // Create users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.log("Error creating users table:", err);
    else console.log("Users table ready");
  });

  // Create parking_slots table
  db.run(`
    CREATE TABLE IF NOT EXISTS parking_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot_number TEXT UNIQUE NOT NULL,
      isOccupied INTEGER DEFAULT 0,
      vehicle_number TEXT,
      phone_number TEXT,
      user_email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.log("Error creating parking_slots table:", err);
    else console.log("Parking slots table ready");
  });

  // Create parking_otps table
  db.run(`
    CREATE TABLE IF NOT EXISTS parking_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot_id INTEGER NOT NULL,
      phone_number TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      used INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (slot_id) REFERENCES parking_slots(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) console.log("Error creating parking_otps table:", err);
    else console.log("Parking OTPs table ready");
  });

  // Seed initial parking slots if none exist
  db.get("SELECT COUNT(*) as count FROM parking_slots", (err, row) => {
    if (err) {
      console.log("Error checking parking slots:", err);
      return;
    }
    
    if (row && row.count === 0) {
      console.log("Seeding initial parking slots...");
      const slotNames = ["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4"];
      const stmt = db.prepare("INSERT INTO parking_slots (slot_number, isOccupied) VALUES (?, 0)");
      
      slotNames.forEach(slotName => {
        stmt.run(slotName, (err) => {
          if (err) console.log("Error seeding slot:", err);
        });
      });
      
      stmt.finalize();
      console.log("Parking slots seeded successfully!");
    }
  });
};

// Initialize database
initDatabase();

// REGISTER
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  db.run(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [name, email, hashedPassword],
    function(err) {
      if (err) return res.status(500).send(err);
      res.send({ message: "User registered" });
    }
  );
});

// REQUEST OTP - Sends OTP via SMS using Twilio
app.post("/otp/request", async (req, res) => {
  const { slotId, phoneNumber } = req.body;
  if (!slotId || !phoneNumber) {
    return res.status(400).send({ message: "slotId and phoneNumber are required" });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const otpHash = await bcrypt.hash(otp, 10);

  // Send OTP via SMS using Twilio
  let devOtp = null;
  if (twilioClient && TWILIO_PHONE_NUMBER !== "your_twilio_phone_number") {
    try {
      await twilioClient.messages.create({
        body: `Your car parking OTP is: ${otp}. Valid for ${OTP_TTL_MINUTES} minutes.`,
        from: TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });
      console.log(`OTP sent to ${phoneNumber}: ${otp}`);
    } catch (smsError) {
      console.log("SMS Error:", smsError.message);
      return res.status(500).send({ message: "Failed to send OTP via SMS: " + smsError.message });
    }
  } else {
    // Fallback: Return OTP in response if Twilio is not configured
    devOtp = otp;
    console.log(`DEV MODE - OTP for ${phoneNumber}: ${otp}`);
  }

  // Calculate expiry time
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + OTP_TTL_MINUTES);

  db.run(
    `INSERT INTO parking_otps (slot_id, phone_number, otp_hash, expires_at, used)
     VALUES (?, ?, ?, ?, 0)`,
    [slotId, phoneNumber, otpHash, expiresAt.toISOString()],
    function(err) {
      if (err) return res.status(500).send(err);
      res.send({
        message: twilioClient ? "OTP sent via SMS" : "OTP generated (SMS not configured - dev mode)",
        expiresInMinutes: OTP_TTL_MINUTES,
        otp: devOtp, // Include OTP in dev mode for testing
      });
    }
  );
});


app.get("/slots", (req, res) => {
  db.all("SELECT * FROM parking_slots", [], (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
});


app.post("/park", (req, res) => {
  const { slotId, vehicleNumber, userEmail, phoneNumber, otp } = req.body;
  if (!slotId || !vehicleNumber || !userEmail || !phoneNumber || !otp) {
    return res.status(400).send({ message: "slotId, vehicleNumber, userEmail, phoneNumber, otp are required" });
  }

  // Validate latest unused, unexpired OTP for this slot+phone.
  db.get(
    `SELECT * FROM parking_otps
     WHERE slot_id = ? AND phone_number = ? AND used = 0 AND expires_at > datetime('now')
     ORDER BY id DESC
     LIMIT 1`,
    [slotId, phoneNumber],
    async (err, result) => {
      if (err) return res.status(500).send(err);
      if (!result) return res.status(401).send({ message: "OTP not found/expired" });

      const otpRow = result;
      const match = await bcrypt.compare(String(otp), otpRow.otp_hash);
      if (!match) return res.status(401).send({ message: "Invalid OTP" });

      db.run("UPDATE parking_otps SET used = 1 WHERE id = ?", [otpRow.id], (markErr) => {
        if (markErr) return res.status(500).send(markErr);

        db.run(
          "UPDATE parking_slots SET isOccupied=1, vehicle_number=?, phone_number=?, user_email=? WHERE id=?",
          [vehicleNumber, phoneNumber, userEmail, slotId],
          function(updateErr) {
            if (updateErr) return res.status(500).send(updateErr);
            res.send({ message: "Car parked successfully" });
          }
        );
      });
    }
  );
});


app.post("/unpark", (req, res) => {
  const { slotId } = req.body;

  db.run(
    "UPDATE parking_slots SET isOccupied=0, vehicle_number=NULL, phone_number=NULL, user_email=NULL WHERE id=?",
    [slotId],
    function(err) {
      if (err) return res.status(500).send(err);
      res.send({ message: "Car removed" });
    }
  );
});


// LOGIN
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.get(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, result) => {
      if (err) return res.status(500).send(err);
      if (!result)
        return res.status(401).send({ message: "User not found" });

      const match = await bcrypt.compare(password, result.password);
      if (!match)
        return res.status(401).send({ message: "Wrong password" });

      res.send({ message: "Login successful", user: result });
    }
  );
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});

