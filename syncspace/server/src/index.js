import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { connectDb } from "./config/db.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import authRoutes from "./routes/auth.js";
import roomRoutes from "./routes/rooms.js";
import { attachSocket } from "./socket/index.js";
import { attachYjs } from "./socket/yjs.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(pinoHttp({ logger }));
app.use("/api", apiLimiter);

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

// Stubs — wire these up when integrating a runner / AI provider.
app.post("/api/exec", (_req, res) =>
  res.status(501).json({ error: "Not implemented. Wire to Judge0/Piston." }),
);
app.post("/api/ai/complete", (_req, res) =>
  res.status(501).json({ error: "Not implemented. Wire to OpenAI or Lovable AI Gateway." }),
);

// Central error handler.
app.use((err, req, res, _next) => {
  req.log?.error({ err }, "unhandled error");
  res.status(500).json({ error: "InternalServerError" });
});

const server = http.createServer(app);
attachSocket(server);
attachYjs(server);

connectDb()
  .then(() => {
    server.listen(env.PORT, () => logger.info(`SyncSpace server on :${env.PORT}`));
  })
  .catch((err) => {
    logger.error({ err }, "Failed to start");
    process.exit(1);
  });
