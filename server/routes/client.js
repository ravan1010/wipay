import express from "express";
import Admin from "../models/Admin.js"
const router = express.Router();

// routes/client.js
router.get('/nearby-admins', async (req, res) => {
  const { lat, lng, radiusInMeters = 500 } = req.query;

  if (!lat || !lng) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  try {
    const admins = await Admin.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          distanceField: 'distance', // output field in meters
          maxDistance: parseInt(radiusInMeters, 10),
          spherical: true,
          query: { isActive: true, isVerified: true }
        }
      },
      {
        $project: {
          storeName: 1,
          upiId: 1,
          distance: { $round: ['$distance', 0] } // round to nearest meter
        }
      },
      { $limit: 20 }
    ]);

    res.json({ admins });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
   