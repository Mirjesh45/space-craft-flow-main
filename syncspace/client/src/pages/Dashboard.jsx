import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { token, user, logout } = useAuth();
  const nav = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [name, setName] = useState("");

  useEffect(() => { api.listRooms(token).then((d) => setRooms(d.rooms)).catch(() => {}); }, [token]);

  async function createRoom(e) {
    e.preventDefault();
    const { room } = await api.createRoom({ name }, token);
    setName("");
    nav(`/r/${room.slug}`);
  }

  return (
    <div className="min-h-full">
      <header className="flex items-center justify-between px-6 py-4 border-b border-neutral-800">
        <div className="font-semibold">SyncSpace</div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-neutral-400">{user?.name}</span>
          <button onClick={logout} className="text-neutral-400 hover:text-neutral-100">Sign out</button>
        </div>
      </header>
      <main className="max-w-3xl mx-auto p-6 space-y-6">
        <form onSubmit={createRoom} className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="New room name"
                 className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2" />
          <button className="bg-indigo-500 hover:bg-indigo-400 rounded-lg px-4 py-2 font-medium">Create</button>
        </form>
        <ul className="divide-y divide-neutral-800 border border-neutral-800 rounded-xl overflow-hidden">
          {rooms.length === 0 && <li className="p-4 text-neutral-500 text-sm">No rooms yet.</li>}
          {rooms.map((r) => (
            <li key={r._id} className="flex items-center justify-between p-4">
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="text-xs text-neutral-500">/{r.slug}</div>
              </div>
              <Link to={`/r/${r.slug}`} className="text-indigo-400 hover:text-indigo-300 text-sm">Open →</Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
