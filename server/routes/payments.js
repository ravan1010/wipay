import express from "express";
import Admin from "../models/Admin.js"
const router = express.Router();

// routes/payments.js
router.get('/upi-payload/:adminId', async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.adminId);
    if (!admin || !admin.isActive) {
      return res.status(404).json({ error: 'Merchant not found' });
    }

    // Build exact NPCI QR string format
    const params = new URLSearchParams({
      pa: admin.upiId.trim(),                     // Merchant VPA (e.g., merchant@ybl)
      pn: admin.storeName.trim(),                 // Payee Store Name
      mc: admin.merchantCategoryCode || '5411',   // Merchant Category Code
      cu: 'INR',
      mode: '02'                                  // 02 = Secure QR / Intent mode
    });

    // Optional: if user typed an amount in your app before clicking
    if (req.query.amount && Number(req.query.amount) > 0) {
      params.append('am', Number(req.query.amount).toFixed(2));
    }

    // Unique reference so the store owner sees it in their bank/UPI statement
    const txnRef = `APP${Date.now().toString().slice(-8)}`;
    params.append('tr', txnRef);
    params.append('tn', `Paid via App - ${txnRef}`);

    const upiUrl = `upi://pay?${params.toString()}`;

    res.json({
      upiUrl,
      storeName: admin.storeName,
      upiId: admin.upiId,
      txnRef
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
