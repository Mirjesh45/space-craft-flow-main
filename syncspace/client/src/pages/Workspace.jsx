import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { connectRoom } from "../lib/yjs.js";
import { createSocket } from "../lib/socket.js";
import Whiteboard from "../components/Whiteboard/Whiteboard.jsx";
import CodeEditor from "../components/CodeEditor/CodeEditor.jsx";
import Cursors from "../components/Presence/Cursors.jsx";

export default function Workspace() {
  const { slug } = useParams();
  const { token, user } = useAuth();
  const [tab, setTab] = useState("board");
  const [cursors, setCursors] = useState({});
  const socketRef = useRef(null);

  // Establish Yjs doc + provider for the room. Whiteboard + editor share it.
  const yjs = useMemo(() => connectRoom(slug, token), [slug, token]);
  useEffect(() => () => { yjs.provider.destroy(); yjs.doc.destroy(); }, [yjs]);

  // Socket.io: presence + cursor sharing (fast, ephemeral).
  useEffect(() => {
    const s = createSocket(token);
    socketRef.current = s;
    s.on("connect", () => s.emit("room:join", { roomSlug: slug }));
    s.on("cursor:move", ({ socketId, x, y, color }) =>
      setCursors((prev) => ({ ...prev, [socketId]: { x, y, color, t: Date.now() } })));
    s.on("presence:leave", ({ socketId }) =>
      setCursors((prev) => { const n = { ...prev }; delete n[socketId]; return n; }));
    return () => s.disconnect();
  }, [slug, token]);

  function onMouseMove(e) {
    socketRef.current?.emit("cursor:move", {
      x: e.clientX, y: e.clientY, color: colorFor(user?.id),
    });
  }

  return (
    <div className="h-full flex flex-col" onMouseMove={onMouseMove}>
      <header className="flex items-center justify-between px-4 py-2 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-neutral-400 hover:text-neutral-100 text-sm">← Rooms</Link>
          <span className="font-medium">/{slug}</span>
        </div>
        <div className="flex bg-neutral-900 border border-neutral-800 rounded-lg p-1 text-sm">
          {["board", "code"].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-md ${tab === t ? "bg-neutral-800 text-neutral-100" : "text-neutral-400"}`}>
              {t === "board" ? "Whiteboard" : "Code"}
            </button>
          ))}
        </div>
        <div className="text-sm text-neutral-500">{user?.name}</div>
      </header>
      <main className="flex-1 relative overflow-hidden">
        {tab === "board" ? <Whiteboard doc={yjs.doc} /> : <CodeEditor doc={yjs.doc} />}
        <Cursors cursors={cursors} />
      </main>
    </div>
  );
}

function colorFor(id = "") {
  const palette = ["#f97316", "#22d3ee", "#a78bfa", "#f472b6", "#4ade80", "#facc15"];
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}
