import express from "express";
import crypto from "crypto";
import Admin from "../models/Admin.js";
import Transaction from "../models/Transaction.js";

const router = express.Router();

// 1. Create a pending UPI payment session
router.get("/upi-payload/:adminId", async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.adminId).lean();
    if (!admin || !admin.isActive) {
      return res.status(404).json({ error: "Store not found or inactive" });
    }

    const parsedAmount = Number(req.query.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: "A valid amount (> 0) is required for auto-verification" });
    }

    const txnRef = `WPY${Date.now()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const fixedAmount = Number(parsedAmount.toFixed(2));

    await Transaction.create({
      adminId: admin._id,
      txnRef,
      amount: fixedAmount,
      upiId: admin.upiId,
      status: "PENDING",
    });

    const params = new URLSearchParams({
      pa: admin.upiId,
      pn: admin.storeName,
      mc: admin.merchantCategoryCode || "5411",
      tr: txnRef,
      tn: `Order ${txnRef}`,
      cu: "INR",
      am: fixedAmount.toFixed(2),
    });

    res.json({
      upiUrl: `upi://pay?${params.toString()}`,
      txnRef,
      amount: fixedAmount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Client polls this every 3 seconds after returning from GPay/PhonePe
router.get("/status/:txnRef", async (req, res) => {
  try {
    const txn = await Transaction.findOne({ txnRef: req.params.txnRef })
      .select("txnRef status amount utr observedAt")
      .lean();

    if (!txn) return res.status(404).json({ error: "Transaction not found" });
    res.json(txn);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;