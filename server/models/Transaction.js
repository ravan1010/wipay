import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
    txnRef: { type: String, required: true, unique: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    upiId: { type: String, required: true },
    utr: { type: String, unique: true, sparse: true }, // Prevents double-crediting the same bank UTR
    status: {
      type: String,
      enum: ["PENDING", "OBSERVED_PAID", "RECONCILED", "EXPIRED", "FAILED"],
      default: "PENDING",
    },
    observedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);