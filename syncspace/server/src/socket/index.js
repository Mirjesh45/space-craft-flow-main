import { Server as SocketIOServer } from "socket.io";
import { verifyToken } from "../middleware/auth.js";
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";

/**
 * Socket.io layer handles ephemeral presence + cursor sharing.
 * Durable document sync (whiteboard shapes, editor content) uses Yjs over a
 * separate WebSocket route (see socket/yjs.js). Splitting them keeps the CRDT
 * traffic off of Socket.io's protocol overhead.
 */
export function attachSocket(httpServer) {
  const io = new SocketIOServer(httpServer, {
    cors: { origin: env.CLIENT_ORIGIN, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Unauthorized"));
      socket.data.user = verifyToken(token);
      next();
    } catch (err) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { sub: userId, email } = socket.data.user;
    logger.info({ userId }, "socket connected");

    socket.on("room:join", ({ roomSlug }) => {
      if (!roomSlug) return;
      socket.join(roomSlug);
      socket.data.roomSlug = roomSlug;
      // Broadcast presence to others in the room.
      socket.to(roomSlug).emit("presence:join", { userId, email, socketId: socket.id });
    });

    socket.on("cursor:move", ({ x, y, color }) => {
      const room = socket.data.roomSlug;
      if (!room) return;
      socket.to(room).emit("cursor:move", { userId, socketId: socket.id, x, y, color });
    });

    socket.on("disconnect", () => {
      const room = socket.data.roomSlug;
      if (room) socket.to(room).emit("presence:leave", { userId, socketId: socket.id });
    });
  });

  return io;
}
