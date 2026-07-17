import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const nav = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", name: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const { token, user } = mode === "login"
        ? await api.login({ email: form.email, password: form.password })
        : await api.register(form);
      login(token, user);
      nav("/");
    } catch (e) {
      setErr(e.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-full flex items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-6">
        <h1 className="text-2xl font-semibold">SyncSpace</h1>
        <p className="text-sm text-neutral-400">{mode === "login" ? "Sign in" : "Create your account"}</p>
        {mode === "register" && (
          <input required placeholder="Name" value={form.name}
                 onChange={(e) => setForm({ ...form, name: e.target.value })}
                 className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2" />
        )}
        <input required type="email" placeholder="Email" value={form.email}
               onChange={(e) => setForm({ ...form, email: e.target.value })}
               className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2" />
        <input required type="password" placeholder="Password (min 8)" value={form.password}
               onChange={(e) => setForm({ ...form, password: e.target.value })}
               className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2" />
        {err && <div className="text-sm text-red-400">{err}</div>}
        <button disabled={busy} className="w-full bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 rounded-lg px-3 py-2 font-medium">
          {busy ? "…" : mode === "login" ? "Sign in" : "Register"}
        </button>
        <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}
                className="w-full text-sm text-neutral-400 hover:text-neutral-200">
          {mode === "login" ? "Need an account? Register" : "Have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
