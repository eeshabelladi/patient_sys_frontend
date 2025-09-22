import express from "express";
import path from "path";
import compression from "compression";
import helmet from "helmet";
import { fileURLToPath } from "url";

const app = express();

// Basic security headers
app.use(helmet());
// Gzip/Brotli compression for faster loads
app.use(compression());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, "public");

// Serve static assets (force no-store to avoid stale caches while iterating)
app.use(
  express.static(publicDir, {
    etag: false,
    maxAge: 0,
    setHeaders: (res) => {
      res.setHeader("Cache-Control", "no-store");
    }
  })
);

// Favicon (avoid 404 noise)
app.get("/favicon.ico", (_req, res) => res.sendStatus(204));

// Fallback to index.html for root
app.get(["/", "/index"], (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(publicDir, "index.html"));
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Patient system UI available at http://localhost:${port}`);
});


