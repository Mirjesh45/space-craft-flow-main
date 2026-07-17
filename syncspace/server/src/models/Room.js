import mongoose from "mongoose";

const MemberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "editor", "viewer"], default: "editor" },
  },
  { _id: false },
);

const RoomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [MemberSchema], default: [] },
    // Yjs doc state is persisted separately (see socket/yjs.js). We only keep metadata here.
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Room = mongoose.model("Room", RoomSchema);
