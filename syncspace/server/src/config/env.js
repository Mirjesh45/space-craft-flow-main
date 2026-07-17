import "dotenv/config";

const required = (name, fallback) => {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing env: ${name}`);
  return v;
};

export const env = {
  PORT: parseInt(required("PORT", "4000"), 10),
  MONGO_URI: required("MONGO_URI", "mongodb://localhost:27017/syncspace"),
  JWT_SECRET: required("JWT_SECRET", "dev-only-change-me"),
  JWT_EXPIRES_IN: required("JWT_EXPIRES_IN", "7d"),
  CLIENT_ORIGIN: required("CLIENT_ORIGIN", "http://localhost:5173"),
  LOG_LEVEL: required("LOG_LEVEL", "info"),
};
