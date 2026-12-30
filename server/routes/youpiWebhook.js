import express from "express";
import crypto from "crypto";
import Transaction from "../models/Transaction.js";

const router = express.Router();

router.post(
  "/youpi",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const secret = process.env.YOUPI_WEBHOOK_SECRET;
      const signature = req.headers["x-youpi-signature"] || "";

      if (!secret || !signature) {
        return res.status(401).json({ error: "Missing webhook secret or signature" });
      }

      const expected = crypto
        .createHmac("sha256", secret)
        .update(req.body)
        .digest("hex");

      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return res.status(401).json({ error: "Invalid signature" });
      }

      const payload = JSON.parse(req.body.toString("utf8"));
      const { event, txnRef, amount, utr, upiId } = payload;

      if (event !== "OBSERVED_SUCCESS") {
        return res.json({ ok: true, ignored: true });
      }

      // Match pending transaction by exact amount + UPI ID (or txnRef if present)
      const query = txnRef
        ? { txnRef, status: "PENDING" }
        : { upiId, amount: Number(amount), status: "PENDING" };

      const txn = await Transaction.findOne(query).sort({ createdAt: -1 });
      if (!txn) {
        return res.status(200).json({ ok: true, note: "No matching pending txn" });
      }

      if (Number(txn.amount.toFixed(2)) !== Number(Number(amount).toFixed(2))) {
        return res.status(400).json({ error: "Amount mismatch" });
      }

      txn.status = "OBSERVED_PAID";
      if (utr) txn.utr = utr;
      txn.observedAt = new Date();
      await txn.save();

      res.json({ ok: true, txnRef: txn.txnRef, status: txn.status });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(200).json({ ok: true, duplicateUtr: true });
      }
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;