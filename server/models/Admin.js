// models/Admin.js (Merchant)
import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
  storeName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: { type: String, required: true },
  // Payment details
  upiId: { type: String, required: true, trim: true }, // e.g., merchant@icici
  merchantCategoryCode: { type: String, default: '5411' }, // e.g., Grocery/General Store
  razorpayAccountId: { type: String }, // Linked Account ID for Razorpay Route (if splitting P2M)
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  // GeoJSON Point for proximity search
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  }
}, { timestamps: true });

// CRITICAL: Create 2dsphere index for geospatial queries
adminSchema.index({ location: '2dsphere' });

const Admin = mongoose.model('Admin', adminSchema);

export default Admin;
