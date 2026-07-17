import { Router } from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import { signToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().email().max(255),
  name: z.string().min(1).max(80),
  password: z.string().min(8).max(200),
});

const loginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(200),
});

router.post("/register", authLimiter, validate({ body: registerSchema }), async (req, res) => {
  const { email, name, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ error: "Email already registered" });
  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ email, name, passwordHash });
  return res.status(201).json({ token: signToken(user), user });
});

router.post("/login", authLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await user.verifyPassword(password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  return res.json({ token: signToken(user), user });
});

export default router;
