import { useEffect, useRef, useState } from "react";

const API_BASE = "https://wipay.onrender.com";

function buildAndroidIntentUrl(upiUrl, packageName) {
  const query = upiUrl.replace(/^upi:\/\//i, "");
  const pkgPart = packageName ? `package=${packageName};` : "";
  return `intent://${query}#Intent;scheme=upi;${pkgPart}end`;
}

export default function App() {
  const [admins, setAdmins] = useState([]);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("Locating nearby stores...");
  const [awaitingReturn, setAwaitingReturn] = useState(false);
  const [fallbackPayload, setFallbackPayload] = useState(null);
  const pendingTxnRef = useRef(null);

  const isAndroid = /Android/i.test(navigator.userAgent);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    if (!navigator.geolocation) {
      setStatus("Geolocation is not supported on this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const params = new URLSearchParams({
            lat: String(coords.latitude),
            lng: String(coords.longitude),
            radiusInMeters: "500",
          });
          const res = await fetch(`${API_BASE}/api/client/nearby-admins?${params}`);
          const data = await res.json();
          setAdmins(data.admins || []);
          setStatus(data.admins?.length ? "" : "No verified stores found nearby.");
        } catch {
          setStatus("Could not load nearby stores.");
        }
      },
      () => setStatus("Location permission is required to find nearby counters."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && awaitingReturn) {
        setAwaitingReturn(false);
        setStatus(
          `Returned from UPI app (Ref: ${pendingTxnRef.current}). Confirm payment with counter if not auto-verified.`
        );
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [awaitingReturn]);

  const launchUpi = async (admin, packageName = "") => {
    const q = amount && Number(amount) > 0 ? `?amount=${encodeURIComponent(amount)}` : "";
    const res = await fetch(`${API_BASE}/api/payments/upi-payload/${admin._id}${q}`);
    if (!res.ok) {
      setStatus("Unable to prepare UPI payment link.");
      return;
    }

    const { upiUrl, txnRef } = await res.json();
    pendingTxnRef.current = txnRef;
    setFallbackPayload({ upiUrl, txnRef, upiId: admin.upiId });

    if (!isMobile) {
      setStatus("Desktop detected: use the UPI ID or deep link below on your phone.");
      return;
    }

    setAwaitingReturn(true);
    const targetUrl =
      isAndroid && packageName ? buildAndroidIntentUrl(upiUrl, packageName) : upiUrl;
    window.location.href = targetUrl;
  };

  return (
    <div className="p-4 max-w-md mx-auto space-y-4">
      <h1 className="text-lg font-semibold">Nearby Counters</h1>
      {status && <p className="text-sm text-gray-600">{status}</p>}

      <div className="space-y-2">
        {admins.map((admin) => (
          <button
            key={admin._id}
            type="button"
            onClick={() => {
              setSelectedAdmin(admin);
              setFallbackPayload(null);
            }}
            className="w-full text-left p-3 rounded border flex justify-between items-center"
          >
            <div>
              <div className="font-medium">{admin.storeName}</div>
              <div className="text-xs text-gray-500">{admin.upiId}</div>
            </div>
            <span className="text-xs font-medium">{admin.distance} m</span>
          </button>
        ))}
      </div>

      {selectedAdmin && (
        <div className="p-4 rounded border space-y-3">
          <div className="font-medium">Pay {selectedAdmin.storeName}</div>
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="0.01"
            placeholder="Optional amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full border rounded px-3 py-2"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => launchUpi(selectedAdmin)}
              className="col-span-2 bg-black text-white rounded py-2.5 font-medium"
            >
              Open UPI App
            </button>
            {isAndroid && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    launchUpi(selectedAdmin, "com.google.android.apps.nbu.paisa.user")
                  }
                  className="border rounded py-2 text-sm"
                >
                  GPay
                </button>
                <button
                  type="button"
                  onClick={() => launchUpi(selectedAdmin, "com.phonepe.app")}
                  className="border rounded py-2 text-sm"
                >
                  PhonePe
                </button>
              </>
            )}
          </div>

          {fallbackPayload && (
            <div className="text-xs bg-gray-50 p-2.5 rounded border space-y-1 break-all">
              <div>
                <strong>Ref:</strong> {fallbackPayload.txnRef}
              </div>
              <div>
                <strong>UPI ID:</strong> {fallbackPayload.upiId}
              </div>
              <a href={fallbackPayload.upiUrl} className="underline text-blue-600">
                Fallback UPI Link
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}