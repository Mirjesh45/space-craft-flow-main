import { WebSocketServer } from "ws";
import * as Y from "yjs";
import * as syncProtocol from "y-protocols/sync";
import * as awarenessProtocol from "y-protocols/awareness";
import { encoding, decoding } from "lib0";
import { verifyToken } from "../middleware/auth.js";
import { logger } from "../config/logger.js";

/**
 * Minimal y-websocket-compatible server:
 *  - one Y.Doc per room
 *  - awareness protocol for cursors/user state (Yjs-side, in addition to Socket.io)
 *  - JWT check on the upgrade URL: /yjs?room=<slug>&token=<jwt>
 *
 * Docs are kept in memory. For production, persist with y-mongodb-provider or
 * y-leveldb — swap `docs.get(...)` with a persistence-aware factory.
 */

const messageSync = 0;
const messageAwareness = 1;

const docs = new Map();

function getDoc(name) {
  let doc = docs.get(name);
  if (!doc) {
    doc = new Y.Doc();
    doc.awareness = new awarenessProtocol.Awareness(doc);
    doc.conns = new Set();
    docs.set(name, doc);
  }
  return doc;
}

function send(conn, buf) {
  if (conn.readyState !== 1) return;
  try {
    conn.send(buf);
  } catch {
    conn.close();
  }
}

function onMessage(conn, doc, message) {
  const encoder = encoding.createEncoder();
  const decoder = decoding.createDecoder(message);
  const type = decoding.readVarUint(decoder);
  switch (type) {
    case messageSync: {
      encoding.writeVarUint(encoder, messageSync);
      syncProtocol.readSyncMessage(decoder, encoder, doc, conn);
      if (encoding.length(encoder) > 1) send(conn, encoding.toUint8Array(encoder));
      break;
    }
    case messageAwareness: {
      awarenessProtocol.applyAwarenessUpdate(doc.awareness, decoding.readVarUint8Array(decoder), conn);
      break;
    }
  }
}

export function attachYjs(httpServer) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (req, socket, head) => {
    if (!req.url?.startsWith("/yjs")) return;
    const url = new URL(req.url, "http://x");
    const token = url.searchParams.get("token");
    const room = url.searchParams.get("room");
    try {
      if (!token || !room) throw new Error("missing");
      verifyToken(token);
    } catch {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, room));
  });

  wss.on("connection", (conn, room) => {
    const doc = getDoc(room);
    doc.conns.add(conn);
    conn.binaryType = "arraybuffer";

    // Initial sync step 1.
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, messageSync);
    syncProtocol.writeSyncStep1(encoder, doc);
    send(conn, encoding.toUint8Array(encoder));

    // Send current awareness state to newcomer.
    const awarenessStates = doc.awareness.getStates();
    if (awarenessStates.size > 0) {
      const awEnc = encoding.createEncoder();
      encoding.writeVarUint(awEnc, messageAwareness);
      encoding.writeVarUint8Array(
        awEnc,
        awarenessProtocol.encodeAwarenessUpdate(doc.awareness, Array.from(awarenessStates.keys())),
      );
      send(conn, encoding.toUint8Array(awEnc));
    }

    conn.on("message", (data) => onMessage(conn, doc, new Uint8Array(data)));

    conn.on("close", () => {
      doc.conns.delete(conn);
      awarenessProtocol.removeAwarenessStates(doc.awareness, [conn], null);
      if (doc.conns.size === 0) {
        // Keep doc in memory for now; add persistence hook here.
        logger.debug({ room }, "yjs room empty");
      }
    });
  });

  // Broadcast doc updates to all conns.
  const broadcast = (doc, msg) => doc.conns.forEach((c) => send(c, msg));
  const origGetDoc = getDoc;
  // Wire per-doc update handlers on first access.
  const wrap = (name) => {
    const doc = origGetDoc(name);
    if (doc._wired) return doc;
    doc._wired = true;
    doc.on("update", (update) => {
      const enc = encoding.createEncoder();
      encoding.writeVarUint(enc, messageSync);
      syncProtocol.writeUpdate(enc, update);
      broadcast(doc, encoding.toUint8Array(enc));
    });
    doc.awareness.on("update", ({ added, updated, removed }) => {
      const changed = added.concat(updated, removed);
      const enc = encoding.createEncoder();
      encoding.writeVarUint(enc, messageAwareness);
      encoding.writeVarUint8Array(enc, awarenessProtocol.encodeAwarenessUpdate(doc.awareness, changed));
      broadcast(doc, encoding.toUint8Array(enc));
    });
    return doc;
  };
  // Re-export wrapped accessor by monkey-patching Map.get for the connection path above.
  const _origGet = docs.get.bind(docs);
  docs.get = (name) => {
    _origGet(name); // ensure existence check
    return wrap(name);
  };
}
