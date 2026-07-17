import { useEffect, useState } from "react";

// Fade out stale cursors so disconnects don't leave ghosts.
export default function Cursors({ cursors }) {
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const now = Date.now();
  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {Object.entries(cursors).map(([id, c]) => {
        const age = now - c.t;
        if (age > 5000) return null;
        return (
          <div key={id} style={{ transform: `translate(${c.x}px, ${c.y}px)`, color: c.color }}
               className="absolute -translate-x-1 -translate-y-1 transition-transform">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 2l7 18 2-8 8-2z" />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
