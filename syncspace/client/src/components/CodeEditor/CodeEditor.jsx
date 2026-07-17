import { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";

const LANGS = ["javascript", "typescript", "python", "go", "rust", "java", "cpp", "html", "css", "json", "markdown"];

/**
 * Monaco editor bound to a Y.Text named "code" on the shared room doc.
 * MonacoBinding handles two-way CRDT sync + remote cursor decorations.
 */
export default function CodeEditor({ doc }) {
  const [lang, setLang] = useState("javascript");
  const bindingRef = useRef(null);

  useEffect(() => () => bindingRef.current?.destroy(), []);

  function onMount(editor) {
    const yText = doc.getText("code");
    bindingRef.current = new MonacoBinding(yText, editor.getModel(), new Set([editor]));
  }

  async function format(editor) {
    await editor.getAction("editor.action.formatDocument")?.run();
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-neutral-800 bg-neutral-900">
        <select value={lang} onChange={(e) => setLang(e.target.value)}
                className="bg-neutral-950 border border-neutral-800 rounded-md px-2 py-1 text-sm">
          {LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <button onClick={() => bindingRef.current && format(bindingRef.current.editors.values().next().value)}
                className="text-sm text-neutral-300 hover:text-white px-2 py-1 rounded-md hover:bg-neutral-800">
          Format
        </button>
        <button disabled className="text-sm text-neutral-500 px-2 py-1" title="Wire to /api/exec">Run ▶</button>
        <button disabled className="text-sm text-neutral-500 px-2 py-1" title="Wire to /api/ai/complete">AI ✨</button>
      </div>
      <div className="flex-1">
        <Editor theme="vs-dark" language={lang} onMount={onMount}
                options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true }} />
      </div>
    </div>
  );
}
