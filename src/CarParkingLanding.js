import { Link } from "react-router-dom";
import React from "react";
import { Car, MapPin, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

export default function CarParkingLanding() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-4">
        <h1 className="text-2xl font-bold text-emerald-400">Smart Parking</h1>
        <div className="flex gap-4">
  <Link
    to="/login"
    className="border border-emerald-400 text-emerald-400 px-5 py-2 rounded-xl font-semibold hover:bg-emerald-400 hover:text-black"
  >
    Login
  </Link>

  <Link
    to="/register"
    className="bg-emerald-500 hover:bg-emerald-600 px-5 py-2 rounded-xl font-semibold shadow-lg"
  >
    Register
  </Link>
</div>

      </nav>

      {/* Hero Section */}
      <section className="grid md:grid-cols-2 gap-8 px-8 md:px-16 py-20 items-center">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl md:text-5xl font-bold leading-tight">
            Smartly & Securely <span className="text-emerald-400">Car Parking</span>
          </h2>
          <p className="mt-6 text-slate-300 text-lg">
            Find, reserve, and manage parking spaces easily with our smart parking solution.
          </p>
          <div className="mt-8 flex gap-4">
            <button className="bg-emerald-500 hover:bg-emerald-600 px-6 py-3 rounded-xl font-semibold shadow-lg">
              Book Parking
            </button>
            <button className="border border-emerald-400 text-emerald-400 px-6 py-3 rounded-xl font-semibold hover:bg-emerald-400 hover:text-black">
              Learn More
            </button>
          </div>
        </motion.div>

        {/* Illustration */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="flex justify-center"
        >
          <div className="bg-slate-700/40 p-10 rounded-3xl shadow-2xl">
            <Car size={120} className="text-emerald-400" />
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-8 md:px-16 py-16 bg-slate-900">
        <h3 className="text-3xl font-bold text-center mb-12">Why Choose ParkEasy?</h3>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-slate-800 p-8 rounded-2xl shadow-lg text-center">
            <MapPin className="mx-auto text-emerald-400" size={40} />
            <h4 className="mt-4 text-xl font-semibold">Live Slot Tracking</h4>
            <p className="mt-3 text-slate-300">Check real-time availability of parking spaces.</p>
          </div>
          <div className="bg-slate-800 p-8 rounded-2xl shadow-lg text-center">
            <ShieldCheck className="mx-auto text-emerald-400" size={40} />
            <h4 className="mt-4 text-xl font-semibold">Secure Parking</h4>
            <p className="mt-3 text-slate-300">24/7 monitored parking for vehicle safety.</p>
          </div>
          <div className="bg-slate-800 p-8 rounded-2xl shadow-lg text-center">
            <Car className="mx-auto text-emerald-400" size={40} />
            <h4 className="mt-4 text-xl font-semibold">Easy Booking</h4>
            <p className="mt-3 text-slate-300">Reserve parking slots in just one click.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-6 text-slate-400">
        © 2025 Yashraj Lagad. All rights reserved.
      </footer>
    </div>
  );
}
