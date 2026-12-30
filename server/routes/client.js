import express from "express";
import Admin from "../models/Admin.js";

const router = express.Router();

router.get("/nearby-admins", async (req, res) => {
  const latitude = Number(req.query.lat);
  const longitude = Number(req.query.lng);
  const radiusInMeters = Math.min(Math.max(parseInt(req.query.radiusInMeters || "500", 10), 50), 10000);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return res.status(400).json({ error: "Valid latitude and longitude are required" });
  }

  try {
    const admins = await Admin.aggregate([
      {
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
          distanceField: "distance",
          maxDistance: radiusInMeters,
          spherical: true,
          query: { isActive: true, isVerified: true },
        },
      },
      {
        $project: {
          storeName: 1,
          upiId: 1,
          merchantCategoryCode: 1,
          distance: { $round: ["$distance", 0] },
        },
      },
      { $limit: 20 },
    ]);

    res.json({ admins });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;