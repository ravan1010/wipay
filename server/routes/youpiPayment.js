import express from "express";

const router = express.Router();

router.post("/create", async (req, res) => {
  try {
    const { orderId, amount } = req.body;

    if (!orderId || !amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment details",
      });
    }

    const response = await fetch(
      `${process.env.YOUPI_API_URL}/api/v1/payments`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Merchant-Id": process.env.YOUPI_MERCHANT_ID,
        },
        body: JSON.stringify({
          orderId,
          amount: Number(amount).toFixed(2),
          currency: "INR",
          returnUrl: `${process.env.FRONTEND_URL}/payment/return`,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("YouPI API error:", data);

      return res.status(response.status).json({
        success: false,
        message: data.message || "YouPI payment creation failed",
      });
    }

    return res.json({
      success: true,
      paymentId: data.paymentId,
      checkoutUrl: data.checkoutUrl,
    });

  } catch (error) {
    console.error("Payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Payment initialization failed",
    });
  }
});

export default router;