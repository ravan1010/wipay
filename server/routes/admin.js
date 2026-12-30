import express from "express";
import Admin from "../models/Admin.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { storeName, email, phone, upiId, lat, lng, mcc } = req.body;

    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
    if (!upiId || !upiRegex.test(upiId.trim())) {
      return res.status(400).json({ error: "Invalid UPI ID format" });
    }

    const latitude = Number(lat);
    const longitude = Number(lng);
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({ error: "Invalid coordinates" });
    }

    const admin = await Admin.create({
      storeName: storeName?.trim(),
      email: email?.trim().toLowerCase(),
      phone: phone?.trim(),
      upiId: upiId.trim(),
      merchantCategoryCode: (mcc || "5411").trim(),
      isVerified: true, // Set to false once you add manual/KYC approval
      location: {
        type: "Point",
        coordinates: [longitude, latitude],
      },
    });

    res.status(201).json({ message: "Admin registered", id: admin._id });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Email is already registered" });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;