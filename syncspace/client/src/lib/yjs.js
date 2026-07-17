import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

const WS = import.meta.env.VITE_WS_URL || "ws://localhost:4000";

/**
 * Connects to the server's y-websocket-compatible endpoint at /yjs.
 * Each room shares a single Y.Doc; whiteboard uses a Y.Array named "shapes"
 * and the editor uses a Y.Text named "code".
 */
export function connectRoom(slug, token) {
  const doc = new Y.Doc();
  const provider = new WebsocketProvider(`${WS}/yjs`, "", doc, {
    params: { room: slug, token },
    // The provider passes the room as the "name" arg; we override via query params
    // so the server can authenticate on upgrade. Setting name="" avoids duplication.
  });
  return { doc, provider };
}
