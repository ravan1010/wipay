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
  const [txnStatus, setTxnStatus] = useState(null); // PENDING | OBSERVED_PAID | RECONCILED | FAILED | EXPIRED
  const [isPolling, setIsPolling] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [fallbackPayload, setFallbackPayload] = useState(null);

  const pendingTxnRef = useRef(null);
  const awaitingReturnRef = useRef(false);

  const isAndroid = /Android/i.test(navigator.userAgent);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const pollOnce = async (txnRef) => {
    const res = await fetch(`${API_BASE}/api/payments/status/${txnRef}`);
    if (!res.ok) return null;
    return res.json();
  };

  // Poll independently of visibilitychange so late webhooks still update the UI
  useEffect(() => {
    if (!isPolling || !pendingTxnRef.current) return;

    const txnRef = pendingTxnRef.current;
    let attempts = 0;
    const maxAttempts = 40; // ~2 minutes at 3s intervals

    const interval = setInterval(async () => {
      attempts += 1;
      try {
        const data = await pollOnce(txnRef);
        if (!data) return;

        setTxnStatus(data.status);

        if (data.status === "OBSERVED_PAID" || data.status === "RECONCILED") {
          setIsPolling(false);
          awaitingReturnRef.current = false;
          setStatus(`Payment verified! Ref: ${data.txnRef} (UTR: ${data.utr || "N/A"})`);
          clearInterval(interval);
        } else if (data.status === "FAILED" || data.status === "EXPIRED") {
          setIsPolling(false);
          awaitingReturnRef.current = false;
          setStatus(`Payment ${data.status.toLowerCase()} for Ref: ${data.txnRef}.`);
          clearInterval(interval);
        } else if (attempts >= maxAttempts) {
          setIsPolling(false);
          setStatus(
            `Still waiting for webhook confirmation (Ref: ${txnRef}). Tap "Check Status" or confirm with counter.`
          );
          clearInterval(interval);
        }
      } catch {
        // Ignore transient network drops while switching apps
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isPolling]);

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
    const onVisibilityChange = async () => {
      if (document.visibilityState === "visible" && awaitingReturnRef.current && pendingTxnRef.current) {
        awaitingReturnRef.current = false;
        const txnRef = pendingTxnRef.current;
        setStatus(`Returned from UPI app (Ref: ${txnRef}). Checking payment verification...`);
        setIsPolling(true);

        try {
          const data = await pollOnce(txnRef);
          if (data?.status === "OBSERVED_PAID" || data?.status === "RECONCILED") {
            setTxnStatus(data.status);
            setIsPolling(false);
            setStatus(`Payment verified! Ref: ${data.txnRef} (UTR: ${data.utr || "N/A"})`);
          }
        } catch {
          // Polling effect will retry
        }
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  const launchUpi = async (admin, packageName = "") => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setStatus("Enter a valid amount greater than 0 before launching UPI.");
      return;
    }

    try {
      setLaunching(true);
      const q = `?amount=${encodeURIComponent(numericAmount.toFixed(2))}`;
      const res = await fetch(`${API_BASE}/api/payments/upi-payload/${admin._id}${q}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setStatus(errData.error || "Unable to prepare UPI payment link.");
        return;
      }

      const { upiUrl, txnRef } = await res.json();
      pendingTxnRef.current = txnRef;
      setTxnStatus("PENDING");
      setFallbackPayload({ upiUrl, txnRef, upiId: admin.upiId });

      if (!isMobile) {
        setStatus("Desktop detected: use the UPI ID or deep link below on your phone.");
        return;
      }

      awaitingReturnRef.current = true;
      setIsPolling(true);

      const targetUrl =
        isAndroid && packageName ? buildAndroidIntentUrl(upiUrl, packageName) : upiUrl;
      window.location.href = targetUrl;
    } catch {
      setStatus("Network error while preparing UPI payment.");
    } finally {
      setLaunching(false);
    }
  };

  const handleManualCheck = async () => {
    if (!pendingTxnRef.current) return;
    try {
      const data = await pollOnce(pendingTxnRef.current);
      if (!data) return;
      setTxnStatus(data.status);
      if (data.status === "OBSERVED_PAID" || data.status === "RECONCILED") {
        setIsPolling(false);
        setStatus(`Payment verified! Ref: ${data.txnRef} (UTR: ${data.utr || "N/A"})`);
      } else {
        setStatus(`Current status: ${data.status} (Ref: ${data.txnRef})`);
      }
    } catch {
      setStatus("Could not refresh payment status right now.");
    }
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
              setTxnStatus(null);
              setIsPolling(false);
              awaitingReturnRef.current = false;
              pendingTxnRef.current = null;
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
            placeholder="Amount in INR (required)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full border rounded px-3 py-2"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={launching}
              onClick={() => launchUpi(selectedAdmin)}
              className="col-span-2 bg-black text-white rounded py-2.5 font-medium disabled:opacity-50"
            >
              {launching ? "Preparing..." : "Open UPI App"}
            </button>
            {isAndroid && (
              <>
                <button
                  type="button"
                  disabled={launching}
                  onClick={() =>
                    launchUpi(selectedAdmin, "com.google.android.apps.nbu.paisa.user")
                  }
                  className="border rounded py-2 text-sm disabled:opacity-50"
                >
                  GPay
                </button>
                <button
                  type="button"
                  disabled={launching}
                  onClick={() => launchUpi(selectedAdmin, "com.phonepe.app")}
                  className="border rounded py-2 text-sm disabled:opacity-50"
                >
                  PhonePe
                </button>
              </>
            )}
          </div>

          {fallbackPayload && (
            <div className="text-xs bg-gray-50 p-2.5 rounded border space-y-1.5 break-all">
              <div>
                <strong>Ref:</strong> {fallbackPayload.txnRef}
              </div>
              <div>
                <strong>Status:</strong> {txnStatus || "PENDING"} {isPolling ? "(polling...)" : ""}
              </div>
              <div>
                <strong>UPI ID:</strong> {fallbackPayload.upiId}
              </div>
              <div className="flex items-center gap-3 pt-1">
                <a href={fallbackPayload.upiUrl} className="underline text-blue-600">
                  Fallback UPI Link
                </a>
                <button
                  type="button"
                  onClick={handleManualCheck}
                  className="underline text-gray-800"
                >
                  Check Status
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}