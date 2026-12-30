
import React, { useState } from "react";
import axios from "axios";

const API_BASE_URL = "https://wipay.onrender.com";

export default function App() {
  const [form, setForm] = useState({
    storeName: "",
    email: "",
    phone: "",
    upiId: "",
    mcc: "5411",
    lat: "",
    lng: "",
  });

  const [locLoading, setLocLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported.");
      return;
    }

    setLocLoading(true);

    navigator.geolocation.getCurrentPosition(
      position => {
        setForm(prev => ({
          ...prev,
          lat: String(position.coords.latitude),
          lng: String(position.coords.longitude),
        }));
        setLocLoading(false);
      },
      error => {
        alert(error.message || "Location unavailable");
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { storeName, email, phone, upiId, lat, lng, mcc } = form;

    if (!storeName.trim() || !email.trim() || !phone.trim() ||
        !upiId.trim() || !lat || !lng) {
      alert("Please complete all fields and capture location.");
      return;
    }

    const upiRegex = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

    if (!upiRegex.test(upiId.trim())) {
      alert("Invalid UPI ID.");
      return;
    }

    const latitude = Number(lat);
    const longitude = Number(lng);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180
    ) {
      alert("Invalid coordinates.");
      return;
    }

    try {
      setSubmitting(true);

      const res = await axios.post(
        `${API_BASE_URL}/api/admin/register`,
        {
          storeName: storeName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          upiId: upiId.trim(),
          mcc: mcc.trim() || "5411",
          lat: latitude,
          lng: longitude,
        }
      );

      alert(`Merchant registered! ID: ${res.data.id}`);

    } catch (err) {
      alert(
        err.response?.data?.error ||
        err.message ||
        "Registration failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
        }

        .merchant-container {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          background: #f3f4f6;
          font-family: Arial, sans-serif;
        }

        .merchant-form {
          width: 100%;
          max-width: 450px;
          display: flex;
          flex-direction: column;
          gap: 15px;
          padding: 30px;
          background: white;
          border-radius: 16px;
          box-shadow: 0 8px 30px rgba(0,0,0,0.08);
        }

        .merchant-form h2 {
          text-align: center;
          color: #111827;
          margin: 0 0 12px;
          font-size: 24px;
        }

        .merchant-form input {
          width: 100%;
          padding: 14px;
          border: 1px solid #d1d5db;
          border-radius: 9px;
          font-size: 15px;
          outline: none;
        }

        .merchant-form input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 2px rgba(37,99,235,0.12);
        }

        .location-row {
          display: flex;
          gap: 10px;
        }

        .location-row input {
          min-width: 0;
          flex: 1;
        }

        .merchant-form button {
          width: 100%;
          padding: 15px;
          border: none;
          border-radius: 9px;
          background: #2563eb;
          color: white;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
        }

        .merchant-form button.location-button {
          background: #e5e7eb;
          color: #111827;
        }

        .merchant-form button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 480px) {
          .merchant-form {
            padding: 22px;
          }
        }
      `}</style>

      <div className="merchant-container">
        <form onSubmit={handleSubmit} className="merchant-form">

          <h2>Merchant Registration</h2>

          <input
            placeholder="Store Name"
            value={form.storeName}
            onChange={e => handleChange("storeName", e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={e => handleChange("email", e.target.value)}
            required
          />

          <input
            type="tel"
            placeholder="Phone Number"
            value={form.phone}
            onChange={e => handleChange("phone", e.target.value)}
            required
          />

          <input
            placeholder="UPI ID (mystore@ybl)"
            value={form.upiId}
            onChange={e => handleChange("upiId", e.target.value)}
            required
          />

          <input
            placeholder="MCC Code"
            value={form.mcc}
            onChange={e => handleChange("mcc", e.target.value)}
          />

          <div className="location-row">
            <input
              placeholder="Latitude"
              value={form.lat}
              onChange={e => handleChange("lat", e.target.value)}
            />

            <input
              placeholder="Longitude"
              value={form.lng}
              onChange={e => handleChange("lng", e.target.value)}
            />
          </div>

          <button
            type="button"
            className="location-button"
            onClick={getCurrentLocation}
            disabled={locLoading}
          >
            {locLoading
              ? "Getting location..."
              : "📍 Use Current Store Location"}
          </button>

          <button type="submit" disabled={submitting}>
            {submitting ? "Registering..." : "Register Store"}
          </button>

        </form>
      </div>
    </>
  );
}
