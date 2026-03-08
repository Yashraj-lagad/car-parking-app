import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const register = async () => {
    if (!name || !email || !password) {
      alert("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post("http://localhost:5000/register", {
        name,
        email,
        password,
      });
      alert("Registration successful! Please login.");
      navigate("/login");
    } catch (error) {
      alert(error.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
      <div className="bg-slate-800 p-8 rounded-xl w-96">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🚗</div>
          <h2 className="text-3xl font-bold text-emerald-400">Register</h2>
          <p className="text-slate-400 text-sm mt-1">Create your account</p>
        </div>

        <input 
          className="w-full mb-3 p-3 bg-slate-700 text-white rounded hover:bg-slate-600"
          placeholder="Full Name" 
          value={name}
          onChange={e => setName(e.target.value)} 
        />

        <input 
          className="w-full mb-3 p-3 bg-slate-700 text-white rounded hover:bg-slate-600"
          placeholder="Email" 
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)} 
        />

        <input 
          type="password" 
          className="w-full mb-4 p-3 bg-slate-700 text-white rounded hover:bg-slate-600"
          placeholder="Password" 
          value={password}
          onChange={e => setPassword(e.target.value)} 
        />

        <button 
          onClick={register}
          disabled={loading}
          className="w-full bg-emerald-500 p-3 rounded text-white font-bold hover:bg-emerald-600 disabled:opacity-50"
        >
          {loading ? "Registering..." : "Register"}
        </button>

        <p className="text-center text-slate-400 mt-4">
          Already have an account?{" "}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}
