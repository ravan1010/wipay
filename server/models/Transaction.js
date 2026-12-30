// models/Transaction.js
import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
  customerPhone: { type: String },
  amount: { type: Number, required: true }, // in INR (paise when sent to PG)
  orderId: { type: String, required: true, unique: true }, // PG Order ID or internal txnRef
  paymentId: { type: String }, // Filled by webhook
  status: { 
    type: String, 
    enum: ['CREATED', 'PENDING', 'SUCCESS', 'FAILED'], 
    default: 'CREATED' 
  }
}, { timestamps: true });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;