import { Router } from "express";
import { z } from "zod";
import crypto from "crypto";
import { Room } from "../models/Room.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  name: z.string().min(1).max(120),
  isPublic: z.boolean().optional(),
});

// List rooms the current user owns or belongs to.
router.get("/", async (req, res) => {
  const uid = req.user.sub;
  const rooms = await Room.find({
    $or: [{ owner: uid }, { "members.user": uid }, { isPublic: true }],
  })
    .sort({ updatedAt: -1 })
    .limit(100);
  res.json({ rooms });
});

router.post("/", validate({ body: createSchema }), async (req, res) => {
  const uid = req.user.sub;
  const slug = crypto.randomBytes(6).toString("hex");
  const room = await Room.create({
    name: req.body.name,
    isPublic: req.body.isPublic ?? false,
    slug,
    owner: uid,
    members: [{ user: uid, role: "owner" }],
  });
  res.status(201).json({ room });
});

router.get("/:slug", async (req, res) => {
  const room = await Room.findOne({ slug: req.params.slug });
  if (!room) return res.status(404).json({ error: "Not found" });
  const uid = req.user.sub;
  const canAccess =
    room.isPublic ||
    room.owner.toString() === uid ||
    room.members.some((m) => m.user.toString() === uid);
  if (!canAccess) return res.status(403).json({ error: "Forbidden" });
  res.json({ room });
});

export default router;
