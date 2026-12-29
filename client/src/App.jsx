import React, { useState, useEffect } from "react";

// Mock data simulating your Node.js/MongoDB backend response
const MOCK_STORES = [
  {
    id: "1",
    storeName: "Sri Sai Supermart",
    ownerName: "Ramesh Kumar",
    bankName: "State Bank of India",
    upiId: "example@oksbi", // Replace with a real test UPI ID
    lat: 12.1558,
    lng: 77.1088,
  },
  , 
  {
    id: "2",
    storeName: "Madhan Kumar B",
    ownerName: "Suresh Gowda",
    bankName: "HDFC Bank",
    upiId: "madhank08145@oksbi", // Replace with a real test UPI ID
    lat: 12.1552,
    lng: 77.1015,
  },
  {
    id: "3",
    storeName: "Bypass Coffee Stop",
    ownerName: "Mahesh",
    bankName: "ICICI Bank",
    upiId: "example@okicici", // Replace with a real test UPI ID
    lat: 12.2958,
    lng: 76.6394,
  },
];

// Haversine formula to calculate distance in kilometers
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function App() {
  const [userLoc, setUserLoc] = useState(null);
  const [locError, setLocError] = useState("");
  const [selectedStore, setSelectedStore] = useState(null);
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => setLocError(`Location error: ${err.message}`),
      { enableHighAccuracy: true }
    );
  }, []);

  // Sort stores by nearest distance if user location is available
  const storesWithDistance = MOCK_STORES.map((store) => ({
    ...store,
    distance: userLoc
      ? getDistanceKm(userLoc.lat, userLoc.lng, store.lat, store.lng)
      : null,
  })).sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));

  // Build the UPI URI
  const getUpiUrl = (store, amt) => {
    const params = new URLSearchParams({
      pa: store.upiId,
      pn: store.storeName, 
      cu: "INR",
      tn: `Payment to ${store.storeName}`,
    }); 
    if (amt && Number(amt) > 0) {
      params.append("am", amt);
    }
    return `upi://pay?${params.toString()}`;
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 font-sans text-slate-800">
      <div className="mx-auto max-w-md space-y-4">
        <header className="rounded-xl bg-blue-600 p-4 text-white shadow">
          <h1 className="text-xl font-bold">Nearby UPI Pay</h1>
          <p className="text-xs text-blue-100">
            {userLoc
              ? `GPS: ${userLoc.lat.toFixed(4)}, ${userLoc.lng.toFixed(4)}`
              : locError || "Fetching your location..."}
          </p>
        </header>

        {/* Store List */}
        {!selectedStore ? (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Select a Nearby Store
            </h2>
            {storesWithDistance.map((store) => (
              <div
                key={store.id}
                onClick={() => setSelectedStore(store)}
                className="cursor-pointer rounded-xl bg-white p-4 shadow-sm transition hover:border-blue-500 hover:shadow border border-slate-200"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {store.storeName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Owner: {store.ownerName} • {store.bankName}
                    </p>
                    <p className="mt-1 font-mono text-xs text-blue-600">
                      {store.upiId}
                    </p>
                  </div>
                  {store.distance !== null && (
                    <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                      {store.distance < 1
                        ? `${Math.round(store.distance * 1000)} m`
                        : `${store.distance.toFixed(1)} km`}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Payment Screen */
          <div className="rounded-xl bg-white p-5 shadow">
            <button
              onClick={() => {
                setSelectedStore(null);
                setAmount("");
              }}
              className="mb-3 text-sm font-medium text-blue-600 hover:underline"
            >
              ← Back to stores
            </button>

            <h2 className="text-lg font-bold">{selectedStore.storeName}</h2>
            <p className="text-sm text-slate-600">
              {selectedStore.ownerName} ({selectedStore.bankName})
            </p>
            <p className="mt-1 font-mono text-xs text-slate-500">
              UPI ID: {selectedStore.upiId}
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Amount (INR)
              </label>
              <input
                type="number"
                placeholder="Enter amount (optional)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-lg font-semibold focus:border-blue-500 focus:outline-none"
              />
            </div>

            <a
              href={getUpiUrl(selectedStore, amount)}
              className="mt-5 block w-full rounded-lg bg-green-600 py-3 text-center font-bold text-white shadow transition hover:bg-green-700"
            >
              Pay with UPI App
            </a>

            <div className="mt-4 rounded-lg bg-slate-50 p-2 text-[11px] break-all text-slate-500 font-mono">
              {getUpiUrl(selectedStore, amount)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}