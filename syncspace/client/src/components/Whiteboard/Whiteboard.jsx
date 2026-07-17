import { useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Rect, Circle, Line, RegularPolygon, Arrow, Transformer, Group, Text } from "react-konva";
import * as Y from "yjs";
import Toolbar from "./Toolbar.jsx";

/**
 * Collaborative whiteboard.
 *  - Shapes live in a Y.Array<Y.Map> named "shapes" on the shared doc.
 *  - Every render reads a plain snapshot; edits mutate Y.Maps in-place (CRDT).
 *  - Undo/redo uses Y.UndoManager scoped to the shapes array.
 *  - Selection, transformer, and clipboard are local state (not synced).
 */
export default function Whiteboard({ doc }) {
  const yShapes = useMemo(() => doc.getArray("shapes"), [doc]);
  const undoMgr = useMemo(() => new Y.UndoManager(yShapes), [yShapes]);
  const [shapes, setShapes] = useState(() => yShapes.toArray().map((m) => m.toJSON()));
  const [tool, setTool] = useState("select");
  const [selectedId, setSelectedId] = useState(null);
  const clipboardRef = useRef(null);
  const stageRef = useRef(null);
  const trRef = useRef(null);

  // Subscribe to Yjs updates → refresh local snapshot.
  useEffect(() => {
    const update = () => setShapes(yShapes.toArray().map((m) => m.toJSON()));
    yShapes.observeDeep(update);
    return () => yShapes.unobserveDeep(update);
  }, [yShapes]);

  // Keyboard shortcuts: undo/redo, copy/paste, delete.
  useEffect(() => {
    const onKey = (e) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key === "z" && !e.shiftKey) { e.preventDefault(); undoMgr.undo(); }
      else if (meta && (e.key === "y" || (e.key === "z" && e.shiftKey))) { e.preventDefault(); undoMgr.redo(); }
      else if (meta && e.key === "c" && selectedId) { clipboardRef.current = shapes.find((s) => s.id === selectedId); }
      else if (meta && e.key === "v" && clipboardRef.current) {
        const s = clipboardRef.current;
        addShape({ ...s, id: crypto.randomUUID(), x: (s.x || 0) + 24, y: (s.y || 0) + 24 });
      }
      else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        e.preventDefault(); deleteSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Attach transformer to the currently selected node.
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const stage = stageRef.current;
    const node = selectedId ? stage.findOne(`#${selectedId}`) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedId, shapes]);

  function addShape(shape) {
    doc.transact(() => {
      const m = new Y.Map();
      Object.entries(shape).forEach(([k, v]) => m.set(k, v));
      yShapes.push([m]);
    });
    setSelectedId(shape.id);
  }

  function updateShape(id, patch) {
    doc.transact(() => {
      for (let i = 0; i < yShapes.length; i++) {
        const m = yShapes.get(i);
        if (m.get("id") === id) { Object.entries(patch).forEach(([k, v]) => m.set(k, v)); return; }
      }
    });
  }

  function deleteSelected() {
    if (!selectedId) return;
    doc.transact(() => {
      for (let i = 0; i < yShapes.length; i++) {
        if (yShapes.get(i).get("id") === selectedId) { yShapes.delete(i, 1); break; }
      }
    });
    setSelectedId(null);
  }

  function reorder(id, delta) {
    for (let i = 0; i < yShapes.length; i++) {
      const m = yShapes.get(i);
      if (m.get("id") !== id) continue;
      const target = Math.max(0, Math.min(yShapes.length - 1, i + delta));
      if (target === i) return;
      doc.transact(() => {
        const json = m.toJSON();
        yShapes.delete(i, 1);
        const newMap = new Y.Map();
        Object.entries(json).forEach(([k, v]) => newMap.set(k, v));
        yShapes.insert(target, [newMap]);
      });
      return;
    }
  }

  function onStageClick(e) {
    if (e.target === e.target.getStage()) { setSelectedId(null); return; }
    if (tool === "select") return;
    const { x, y } = e.target.getStage().getPointerPosition();
    const base = { id: crypto.randomUUID(), x, y, rotation: 0, fill: "#6366f1", stroke: "#c7d2fe" };
    switch (tool) {
      case "rect":    addShape({ ...base, type: "rect", width: 120, height: 80 }); break;
      case "circle":  addShape({ ...base, type: "circle", radius: 50 }); break;
      case "triangle":addShape({ ...base, type: "triangle", radius: 60 }); break;
      case "diamond": addShape({ ...base, type: "diamond", radius: 60 }); break;
      case "arrow":   addShape({ ...base, type: "arrow", points: [0, 0, 120, 0], fill: "#e5e7eb", stroke: "#e5e7eb" }); break;
      case "line":    addShape({ ...base, type: "line", points: [0, 0, 120, 0], stroke: "#e5e7eb" }); break;
      case "sticky":  addShape({ ...base, type: "sticky", width: 160, height: 120, fill: "#fde68a", text: "Note" }); break;
      default: break;
    }
    setTool("select");
  }

  return (
    <div className="absolute inset-0 flex">
      <Toolbar tool={tool} setTool={setTool} onDelete={deleteSelected} onUndo={() => undoMgr.undo()}
               onRedo={() => undoMgr.redo()} onFront={() => selectedId && reorder(selectedId, +999)}
               onBack={() => selectedId && reorder(selectedId, -999)} hasSelection={!!selectedId} />
      <Stage ref={stageRef} width={window.innerWidth - 64} height={window.innerHeight - 56}
             onMouseDown={onStageClick} className="flex-1 bg-neutral-950">
        <Layer>
          {shapes.map((s) => <ShapeNode key={s.id} s={s} onSelect={() => setSelectedId(s.id)}
                                        onChange={(p) => updateShape(s.id, p)} />)}
          <Transformer ref={trRef} rotateEnabled anchorSize={8} borderStroke="#6366f1" anchorStroke="#6366f1" />
        </Layer>
      </Stage>
    </div>
  );
}

function ShapeNode({ s, onSelect, onChange }) {
  const common = {
    id: s.id, x: s.x, y: s.y, rotation: s.rotation || 0, draggable: true,
    onClick: onSelect, onTap: onSelect,
    onDragEnd: (e) => onChange({ x: e.target.x(), y: e.target.y() }),
    onTransformEnd: (e) => {
      const n = e.target;
      const patch = { x: n.x(), y: n.y(), rotation: n.rotation() };
      const sx = n.scaleX(), sy = n.scaleY();
      n.scaleX(1); n.scaleY(1);
      if (s.type === "rect" || s.type === "sticky") { patch.width = Math.max(20, (s.width || 100) * sx); patch.height = Math.max(20, (s.height || 100) * sy); }
      else if (s.type === "circle" || s.type === "triangle" || s.type === "diamond") { patch.radius = Math.max(10, (s.radius || 40) * Math.max(sx, sy)); }
      onChange(patch);
    },
  };
  switch (s.type) {
    case "rect":     return <Rect {...common} width={s.width} height={s.height} fill={s.fill} stroke={s.stroke} cornerRadius={6} />;
    case "circle":   return <Circle {...common} radius={s.radius} fill={s.fill} stroke={s.stroke} />;
    case "triangle": return <RegularPolygon {...common} sides={3} radius={s.radius} fill={s.fill} stroke={s.stroke} />;
    case "diamond":  return <RegularPolygon {...common} sides={4} radius={s.radius} fill={s.fill} stroke={s.stroke} />;
    case "arrow":    return <Arrow {...common} points={s.points} fill={s.fill} stroke={s.stroke} strokeWidth={3} pointerLength={12} pointerWidth={12} />;
    case "line":     return <Line {...common} points={s.points} stroke={s.stroke} strokeWidth={3} />;
    case "sticky":
      return (
        <Group {...common}>
          <Rect width={s.width} height={s.height} fill={s.fill} cornerRadius={4} shadowBlur={8} shadowOpacity={0.2} />
          <Text text={s.text || ""} width={s.width} height={s.height} padding={12} fontSize={16} fill="#111827" />
        </Group>
      );
    default: return null;
  }
}
