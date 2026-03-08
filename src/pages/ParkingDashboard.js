import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function ParkingDashboard() {
  const [slots, setSlots] = useState([]);
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();
  const userEmail = localStorage.getItem("userEmail");

  useEffect(() => {
    if (!userEmail) navigate("/login");
    fetchSlots();
  }, [userEmail, navigate]);

  const fetchSlots = async () => {
    try {
      const res = await fetch("http://localhost:5000/slots");
      if (!res.ok) throw new Error("Failed to fetch slots");
      const data = await res.json();
      setSlots(data);
    } catch (error) {
      console.error("Error fetching slots:", error);
      alert("Error loading parking slots");
    }
  };

  const handleSlotClick = async (slot) => {
    let actionType;
    let vehicleNumber = slot.vehicle_number;

    if (!slot.isOccupied) {
      vehicleNumber = prompt("Enter vehicle number");
      if (!vehicleNumber) return;
      actionType = "park";

      try {
        await fetch("http://localhost:5000/park", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slotId: slot.id, vehicleNumber, userEmail }),
        });
      } catch (error) {
        alert("Error parking car");
        return;
      }
    } else {
      actionType = "unpark";
      try {
        await fetch("http://localhost:5000/unpark", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slotId: slot.id }),
        });
      } catch (error) {
        alert("Error unparking car");
        return;
      }
    }

    setHistory((prev) => [
      { slotId: slot.id, vehicleNumber, action: actionType, time: new Date().toLocaleTimeString() },
      ...prev,
    ]);

    fetchSlots();
  };

  const total = slots.length;
  const occupied = slots.filter((s) => s.isOccupied).length;

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl text-emerald-400 font-bold">Parking Dashboard</h1>
        <button
          onClick={() => {
            localStorage.clear();
            window.location.href = "/#/login";
          }}
          className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded font-semibold transition"
        >
          Logout
        </button>
      </div>

      <div className="mb-6 bg-slate-800 p-4 rounded-xl">
        <h2 className="text-xl font-bold text-emerald-400 mb-3">Parking Summary</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-slate-400 text-sm">Total Slots</p>
            <p className="text-2xl font-bold">{total}</p>
          </div>
          <div>
            <p className="text-slate-400 text-sm">Occupied</p>
            <p className="text-2xl font-bold text-red-500">{occupied}</p>
          </div>
          <div>
            <p className="text-slate-400 text-sm">Available</p>
            <p className="text-2xl font-bold text-emerald-500">{total - occupied}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {slots.map((slot) => (
          <div
            key={slot.id}
            onClick={() => handleSlotClick(slot)}
            className={`cursor-pointer p-4 rounded-xl text-center border-2 transition hover:scale-105 ${
              slot.isOccupied
                ? "bg-red-500/20 border-red-500 hover:bg-red-500/30"
                : "bg-emerald-500/20 border-emerald-500 hover:bg-emerald-500/30"
            }`}
          >
            <div className="text-3xl mb-2">{slot.isOccupied ? "🚗" : "⬜"}</div>
            <div className="font-bold">Slot {slot.id}</div>
            <div className="text-sm text-slate-300">{slot.isOccupied ? slot.vehicle_number : "Free"}</div>
          </div>
        ))}
      </div>

      {history.length > 0 && (
        <div className="bg-slate-800 p-4 rounded-xl">
          <h2 className="text-xl font-bold text-emerald-400 mb-3">Parking Report</h2>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-600">
                <th className="py-2 px-2 text-slate-400">Slot</th>
                <th className="py-2 px-2 text-slate-400">Vehicle</th>
                <th className="py-2 px-2 text-slate-400">Action</th>
                <th className="py-2 px-2 text-slate-400">Time</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, idx) => (
                <tr key={idx} className="border-b border-slate-700 hover:bg-slate-700/50">
                  <td className="py-2 px-2">{h.slotId}</td>
                  <td className="py-2 px-2">{h.vehicleNumber}</td>
                  <td className="py-2 px-2">
                    <span className={h.action === "park" ? "text-red-400" : "text-emerald-400"}>
                      {h.action.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-slate-400">{h.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ParkingDashboard;
