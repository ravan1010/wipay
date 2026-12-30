import express from "express";
import Admin from "../models/Admin.js"
const router = express.Router();
 

// routes/admin.js
router.post('/register', async (req, res) => {
  try {
    const { storeName, email, phone, upiId, lat, lng, mcc } = req.body;

    // Basic UPI ID regex check
    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
    if (!upiRegex.test(upiId)) {
      return res.status(400).json({ error: 'Invalid UPI ID format' });
    }

    const admin = await Admin.create({
      storeName,
      email,
      phone,
      upiId,
      merchantCategoryCode: mcc || '5411',
      location: {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)] // [lng, lat]
      }
    });

    res.status(201).json({ message: 'Admin registered', id: admin._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
