
import React, { useState } from "react";
import axios from "axios";

export default function YoupiPay({ orderId }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePayment = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.post(
        "https://api.evo10.in/api/payments/create-checkout",
        { orderId },
        { withCredentials: true }
      );

      const { checkoutUrl } = response.data;

      if (!checkoutUrl) {
        throw new Error("Checkout URL not received");
      }

      window.location.assign(checkoutUrl);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Payment initialization failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="youpi-payment">
      <h3>Pay with UPI</h3>

      <button
        onClick={handlePayment}
        disabled={loading}
      >
        {loading ? "Connecting..." : "Continue to YouPI Payment"}
      </button>

      {error && <p className="error">{error}</p>}

      <style>{`
        .youpi-payment {
          max-width: 380px;
          margin: 20px auto;
          padding: 24px;
          border: 1px solid #ddd;
          border-radius: 15px;
          text-align: center;
        }

        .youpi-payment button {
          width: 100%;
          padding: 15px;
          background: #2563eb;
          color: white;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          font-size: 16px;
        }

        .youpi-payment button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .error {
          color: red;
        }
      `}</style>
    </div>
  );
}
