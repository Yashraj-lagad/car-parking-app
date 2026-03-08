const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
app.use(cors());
app.use(express.json());

// MySQL connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "", // your mysql password
  database: "car_parking",
});

db.connect(err => {
  if (err) {
    console.log(err);
  } else {
    console.log("MySQL Connected");
  }
});

// REGISTER
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  db.query(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [name, email, hashedPassword],
    (err) => {
      if (err) return res.status(500).send(err);
      res.send({ message: "User registered" });
    }
  );
});


app.get("/slots", (req, res) => {
  db.query("SELECT * FROM parking_slots", (err, result) => {
    if (err) return res.status(500).send(err);
    res.send(result);
  });
});


app.post("/park", (req, res) => {
  const { slotId, vehicleNumber, userEmail } = req.body;

  db.query(
    "UPDATE parking_slots SET isOccupied=1, vehicle_number=?, user_email=? WHERE id=?",
    [vehicleNumber, userEmail, slotId],
    (err) => {
      if (err) return res.status(500).send(err);
      res.send({ message: "Car parked successfully" });
    }
  );
});


app.post("/unpark", (req, res) => {
  const { slotId } = req.body;

  db.query(
    "UPDATE parking_slots SET isOccupied=0, vehicle_number=NULL, user_email=NULL WHERE id=?",
    [slotId],
    (err) => {
      if (err) return res.status(500).send(err);
      res.send({ message: "Car removed" });
    }
  );
});


// LOGIN
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, result) => {
      if (err) return res.status(500).send(err);
      if (result.length === 0)
        return res.status(401).send({ message: "User not found" });

      const match = await bcrypt.compare(password, result[0].password);
      if (!match)
        return res.status(401).send({ message: "Wrong password" });

      res.send({ message: "Login successful", user: result[0] });
    }
  );
});

// Initialize database tables
const initDatabase = () => {
  // Create users table
  db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.log("Error creating users table:", err);
    else console.log("Users table ready");
  });

  // Create parking_slots table
  db.query(`
    CREATE TABLE IF NOT EXISTS parking_slots (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slot_number VARCHAR(50) UNIQUE NOT NULL,
      isOccupied INT DEFAULT 0,
      vehicle_number VARCHAR(50),
      user_email VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.log("Error creating parking_slots table:", err);
    else console.log("Parking slots table ready");
  });
};

// Initialize database on connection
setTimeout(initDatabase, 1000);

app.listen(5000, () => {
  console.log("Server running on port 5000");
});