
import React, { useState } from "react";
import axios from "axios";
import "./app.css";

const API_BASE_URL = "https://wipay.onrender.com";

export default function app() {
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

    if (!storeName || !email || !phone || !upiId || !lat || !lng) {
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
          onClick={getCurrentLocation}
          disabled={locLoading}
        >
          {locLoading ? "Getting location..." : "📍 Use Current Store Location"}
        </button>

        <button type="submit" disabled={submitting}>
          {submitting ? "Registering..." : "Register Store"}
        </button>
      </form>
    </div>
  );
}
