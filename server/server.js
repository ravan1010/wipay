import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dbconnection from "./db.js";
import youpiPaymentRouter from "./routes/youpiPayment.js";
import adminRouter from "./routes/admin.js";
import clientRouter from "./routes/client.js";
import youpiWebhookRouter from "./routes/youpiWebhook.js";


const port = process.env.PORT || 5001;
const app = express();

app.use(express.urlencoded({ extended: true, limit: "200mb" }));
app.use(express.json({ limit: "200mb" }));
app.use(cookieParser());

const allowedOrigins = [
  "http://localhost:5173",
  "https://admin-lyart-nine-40.vercel.app",
  "https://client-black-five-60.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.get("/i", (req, res) => {
  res.send("connected");
});

app.use("/api/payments", youpiPaymentRouter);
app.use("/api/admin", adminRouter);
app.use("/api/client", clientRouter);

app.use("/api/webhooks", youpiWebhookRouter);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "../frontend/dist")));
app.get("/slug", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
});

dbconnection().then(() => {
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
});