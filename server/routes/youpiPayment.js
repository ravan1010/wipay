import express from "express";
import crypto from "crypto";
import Admin from "../models/Admin.js";

const router = express.Router();

router.get("/upi-payload/:adminId", async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.adminId).lean();
    if (!admin || !admin.isActive) {
      return res.status(404).json({ error: "Store not found or inactive" });
    }

    const txnRef = `WPY${Date.now()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const params = new URLSearchParams({
      pa: admin.upiId,
      pn: admin.storeName,
      mc: admin.merchantCategoryCode || "5411",
      tr: txnRef,
      tn: `Order ${txnRef}`,
      cu: "INR",
    });

    if (req.query.amount !== undefined && req.query.amount !== "") {
      const parsedAmount = Number(req.query.amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ error: "Invalid amount" });
      }
      params.set("am", parsedAmount.toFixed(2));
    }

    const upiUrl = `upi://pay?${params.toString()}`;
    res.json({ upiUrl, txnRef });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;