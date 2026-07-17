const tools = [
  ["select", "Select"], ["rect", "▭ Rect"], ["circle", "◯ Circle"], ["triangle", "△ Tri"],
  ["diamond", "◇ Diamond"], ["arrow", "→ Arrow"], ["line", "─ Line"], ["sticky", "▤ Note"],
];

export default function Toolbar({ tool, setTool, onDelete, onUndo, onRedo, onFront, onBack, hasSelection }) {
  return (
    <aside className="w-16 border-r border-neutral-800 bg-neutral-900 flex flex-col items-stretch py-2 gap-1">
      {tools.map(([id, label]) => (
        <button key={id} onClick={() => setTool(id)}
                title={label}
                className={`mx-1 rounded-md px-1 py-2 text-xs ${tool === id ? "bg-indigo-500 text-white" : "text-neutral-300 hover:bg-neutral-800"}`}>
          {label}
        </button>
      ))}
      <div className="mt-2 border-t border-neutral-800 pt-2 flex flex-col gap-1">
        <button onClick={onUndo} className="mx-1 rounded-md px-1 py-1 text-xs text-neutral-300 hover:bg-neutral-800">↶ Undo</button>
        <button onClick={onRedo} className="mx-1 rounded-md px-1 py-1 text-xs text-neutral-300 hover:bg-neutral-800">↷ Redo</button>
        <button disabled={!hasSelection} onClick={onFront} className="mx-1 rounded-md px-1 py-1 text-xs text-neutral-300 hover:bg-neutral-800 disabled:opacity-40">↑ Front</button>
        <button disabled={!hasSelection} onClick={onBack} className="mx-1 rounded-md px-1 py-1 text-xs text-neutral-300 hover:bg-neutral-800 disabled:opacity-40">↓ Back</button>
        <button disabled={!hasSelection} onClick={onDelete} className="mx-1 rounded-md px-1 py-1 text-xs text-red-400 hover:bg-neutral-800 disabled:opacity-40">Delete</button>
      </div>
    </aside>
  );
}
