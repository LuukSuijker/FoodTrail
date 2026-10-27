import express from "express";
import cookieParser from "cookie-parser";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { purgeExpiredPayments } from "./db.js";
import { authRouter } from "./routes/auth.js";
import { placesRouter } from "./routes/places.js";
import { visitsRouter } from "./routes/visits.js";
import { wishlistRouter } from "./routes/wishlist.js";
import { statsRouter } from "./routes/stats.js";
import { billingRouter } from "./routes/billing.js";
import { exportRouter } from "./routes/export.js";
import { uploadsRouter } from "./routes/uploads.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json());
app.use(cookieParser());

app.use("/uploads", uploadsRouter);

app.use("/api/auth", authRouter);
app.use("/api/places", placesRouter);
app.use("/api/visits", visitsRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/stats", statsRouter);
app.use("/api/billing", billingRouter);
app.use("/api/export", exportRouter);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// In productie: serveer de gebouwde frontend.
const distDir = join(__dirname, "..", "dist");
if (process.env.NODE_ENV === "production" && existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (_req, res) => res.sendFile(join(distDir, "index.html")));
}

// Verlopen bewaarde betalingen opruimen: bij start en daarna dagelijks.
const runPurge = () => {
  const n = purgeExpiredPayments();
  if (n) console.log(`🧹 ${n} betaling(en) na bewaartermijn verwijderd`);
};
runPurge();
setInterval(runPurge, 24 * 60 * 60 * 1000);

app.listen(PORT, () => {
  console.log(`🍽️  FoodTrail API draait op http://localhost:${PORT}`);
});
