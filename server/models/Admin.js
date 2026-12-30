import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    storeName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    upiId: { type: String, required: true, trim: true },
    merchantCategoryCode: { type: String, default: "5411" },
    razorpayAccountId: { type: String },
    isVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
  },
  { timestamps: true }
);

adminSchema.index({ location: "2dsphere" });

const Admin = mongoose.model("Marchent", adminSchema);

export default Admin;