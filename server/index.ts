import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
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
const IS_PROD = process.env.NODE_ENV === "production";

// Achter een reverse proxy (de meeste hosting) ziet de server anders alle bezoekers als
// hetzelfde IP-adres, waardoor iedereen één limiet deelt. Bijv. TRUST_PROXY=1 (één proxy).
if (process.env.TRUST_PROXY) {
  const v = process.env.TRUST_PROXY;
  app.set("trust proxy", /^\d+$/.test(v) ? Number(v) : v);
}

// Security-headers. De CSP staat alleen toe wat de app echt nodig heeft:
// eigen scripts, kaartdata van OpenFreeMap en de MapLibre-worker.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"], // React gebruikt inline style-attributen
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'", "https://tiles.openfreemap.org"],
        workerSrc: ["'self'", "blob:"],
        childSrc: ["'self'", "blob:"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: IS_PROD ? [] : null,
      },
    },
    strictTransportSecurity: IS_PROD,
  }),
);

app.use(express.json({ limit: "100kb" }));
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
