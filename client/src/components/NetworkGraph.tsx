import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed, Maximize2, Minimize2, Minus, Plus, Search, X } from "lucide-react";
import type { Person } from "@/data/types";
import { abbreviateAll, sameName } from "@/lib/names";
import { ForceSim, type SimLink, type SimNode } from "@/lib/forceLayout";

type Point = { id: string; x: number; y: number };
type Hub = { id: string; label: string; abbr: string; count: number; x: number; y: number; members: string[] };
type Segment = { a: string; b: string; bridge?: boolean };

/** How people are grouped: the "root" of the map. */
export type MapRoot = "batch" | "section";

/** The name shown for a group; people without a section are "Not specified". */
const hubLabel = (label: string) => (label === "No section yet" ? "Not specified" : label);
const yearOf = (label: string) => Number(label.replace(/\D/g, "")) || 0;
const NO_SECTION = "No section yet";

/**
 * Rooted layout: every group (a batch, or a section) is a hub, and its people
 * sit in a ring around it. Faculty & staff stay in a small row along the bottom.
 */
function layoutRooted(people: Person[], root: MapRoot) {
  const alumni = people.filter(p => p.batch !== "Faculty");
  const faculty = people.filter(p => p.batch === "Faculty");
  const keyOf = (p: Person) =>
    root === "batch" ? p.batch : p.section && p.section !== "Unlisted" ? p.section : NO_SECTION;

  const groups = new Map<string, Person[]>();
  alumni.forEach(p => groups.set(keyOf(p), [...(groups.get(keyOf(p)) ?? []), p]));
  const keys = Array.from(groups.keys()).sort((a, b) =>
    root === "batch" ? yearOf(b) - yearOf(a) : a === NO_SECTION ? 1 : b === NO_SECTION ? -1 : a.localeCompare(b)
  );

  const pos = new Map<string, Point>();
  const hubs: Hub[] = [];
  const segments: Segment[] = [];
  const n = keys.length;
  const abbr = abbreviateAll(keys);

  keys.forEach((key, gi) => {
    let cx = 50;
    let cy = 44;
    if (root === "section") {
      // every section is a labelled rectangle in a row at the top (staggered when crowded)
      cx = n === 1 ? 50 : 12 + gi * (76 / (n - 1));
      cy = 9 + (n > 5 && gi % 2 ? 11 : 0);
    } else if (n === 2) {
      cx = gi === 0 ? 29 : 71;
    } else if (n >= 3) {
      const ang = (gi / n) * Math.PI * 2 - Math.PI / 2;
      cx = 50 + Math.cos(ang) * 31;
      cy = 42 + Math.sin(ang) * 26;
    }
    const members = [...(groups.get(key) ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    const hubId = `hub:${root}:${key}`;
    hubs.push({ id: hubId, label: key, abbr: abbr[key], count: members.length, x: cx, y: cy, members: members.map(m => m.id) });

    const perRing = 10;
    const base = root === "section" ? 12 : n === 1 ? 18 : n === 2 ? 15 : 11;
    const ringY = root === "section" ? cy + 26 : cy;
    members.forEach((p, i) => {
      const ring = Math.floor(i / perRing);
      const inRing = Math.min(perRing, members.length - ring * perRing);
      const idx = i - ring * perRing;
      const r = base + ring * (n === 1 ? 9 : 6);
      const ang = (idx / inRing) * Math.PI * 2 - Math.PI / 2 + ring * 0.4;
      pos.set(p.id, {
        id: p.id,
        x: Math.min(94, Math.max(6, cx + Math.cos(ang) * r)),
        y: Math.min(86, Math.max(9, ringY + Math.sin(ang) * r * 1.5)),
      });
      segments.push({ a: hubId, b: p.id });
    });
  });

  faculty.forEach((p, i) => {
    const x = faculty.length === 1 ? 50 : 14 + (i / (faculty.length - 1)) * 72;
    pos.set(p.id, { id: p.id, x, y: 93 });
  });

  // alumni connect to the faculty member they named as adviser
  people.forEach(p => {
    if (!p.mentor) return;
    const m = people.find(q => q.batch === "Faculty" && sameName(q.name, p.mentor!));
    if (m) segments.push({ a: p.id, b: m.id, bridge: true });
  });

  return { pos, hubs, segments };
}

export default function NetworkGraph({
  compact: compactProp = false,
  people,
  root = "batch",
  onOpenProfile,
}: {
  compact?: boolean;
  people: Person[];
  root?: MapRoot;
  /** Lets the selected person's profile be opened (and edited) from the map. */
  onOpenProfile?: (personId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  /** The small overview map becomes the full, interactive map while it is full screen. */
  const compact = compactProp && !fullscreen;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Real browser full screen where it exists; a full-window layer where it doesn't (e.g. iPhone Safari)
  const enterFullscreen = () => {
    setFullscreen(true);
    wrapRef.current?.requestFullscreen?.().catch(() => {});
  };
  const exitFullscreen = () => {
    setFullscreen(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  };
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && exitFullscreen();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [fullscreen]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    sx: number; sy: number; px: number; py: number; moved: boolean;
    pinchDist?: number; pinchZoom?: number;
  } | null>(null);
  const justDragged = useRef(false);
  const view = useRef({ zoom: 1, pan: { x: 0, y: 0 } });
  view.current = { zoom, pan };

  const MIN_ZOOM = 0.4;
  const MAX_ZOOM = 2.5;
  const clampPan = (v: number) => Math.max(-160, Math.min(160, v));

  /** Zoom keeping the point under (cx, cy), in percent of the canvas, where it is. */
  const zoomTo = (nextZoom: number, cx = 50, cy = 50) => {
    const { zoom: z, pan: p } = view.current;
    const z2 = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
    if (z2 === z) return;
    setPan({
      x: clampPan(p.x + ((cx - 50 - p.x) / z) * (z - z2)),
      y: clampPan(p.y + ((cy - 50 - p.y) / z) * (z - z2)),
    });
    setZoom(z2);
  };
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Ctrl/⌘ + scroll (or a trackpad pinch) zooms; plain scroll still scrolls the page
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || compact) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomTo(
        view.current.zoom * Math.exp(-e.deltaY * 0.0025),
        ((e.clientX - r.left) / r.width) * 100,
        ((e.clientY - r.top) / r.height) * 100
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [compact]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (compact) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      gesture.current = {
        sx: e.clientX, sy: e.clientY, px: view.current.pan.x, py: view.current.pan.y, moved: false,
      };
    } else if (pointers.current.size === 2 && gesture.current) {
      const [a, b] = Array.from(pointers.current.values());
      gesture.current.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      gesture.current.pinchZoom = view.current.zoom;
      gesture.current.moved = true;
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    const el = canvasRef.current;
    if (compact || !g || !el || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = el.getBoundingClientRect();
    if (pointers.current.size >= 2 && g.pinchDist && g.pinchZoom) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomTo(
        g.pinchZoom * (dist / g.pinchDist),
        (((a.x + b.x) / 2 - rect.left) / rect.width) * 100,
        (((a.y + b.y) / 2 - rect.top) / rect.height) * 100
      );
      return;
    }
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) > 4) {
      g.moved = true;
      setPanning(true);
      el.setPointerCapture?.(e.pointerId); // only once it is a drag, so taps still reach the dots
    }
    if (g.moved) {
      setPan({
        x: clampPan(g.px + (dx / rect.width) * 100),
        y: clampPan(g.py + (dy / rect.height) * 100),
      });
    }
  };
  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    if (pointers.current.size === 0) {
      if (g.moved) {
        justDragged.current = true;
        window.setTimeout(() => (justDragged.current = false), 0);
      }
      gesture.current = null;
      setPanning(false);
    } else if (pointers.current.size === 1) {
      // went from pinch back to one finger: restart the drag from here
      const [rest] = Array.from(pointers.current.values());
      gesture.current = { sx: rest.x, sy: rest.y, px: view.current.pan.x, py: view.current.pan.y, moved: true };
    }
  };
  const pick = (id: string) => {
    if (justDragged.current) return;
    setSelected(prev => (prev === id ? null : id));
  };

  // Only rebuild when the people or their groups really change, not on every refresh
  const sig = people.map(p => `${p.id}|${p.name}|${p.batch}|${p.section}|${p.mentor ?? ""}`).join("¦");
  const { pos, hubs, segments } = useMemo(() => layoutRooted(people, root), [sig, root]);
  // Bridge lines to the same faculty member fan out as separate curves instead of stacking up
  const bends = useMemo(() => {
    const byFaculty = new Map<string, number[]>();
    segments.forEach((sg, i) => {
      if (!sg.bridge) return;
      byFaculty.set(sg.b, [...(byFaculty.get(sg.b) ?? []), i]);
    });
    const out = new Map<number, number>();
    byFaculty.forEach(idxs =>
      idxs.forEach((i, rank) => out.set(i, (rank - (idxs.length - 1) / 2) * 7 + (idxs.length === 1 ? 6 : 0)))
    );
    return out;
  }, [segments]);

  // The living part: a force simulation that starts bunched up and eases outward
  const simRef = useRef<ForceSim | null>(null);
  const sim = useMemo(() => {
    const prev = simRef.current;
    const nodes: SimNode[] = [];
    const jitter = () => (Math.random() - 0.5) * 6;
    const add = (id: string, kind: SimNode["kind"], lx: number, ly: number) => {
      const old = prev?.byId.get(id);
      nodes.push({
        id,
        kind,
        x: old ? old.x : 50 + (lx - 50) * 0.3 + jitter(),
        y: old ? old.y : 46 + (ly - 46) * 0.3 + jitter(),
        vx: 0,
        vy: 0,
        pinned: false,
        homeX: kind === "faculty" ? lx : undefined,
        homeY: kind === "faculty" ? ly : undefined,
      });
    };
    hubs.forEach(h => {
      add(h.id, "hub", h.x, h.y);
      if (root === "section") {
        const node = nodes[nodes.length - 1];
        node.homeX = h.x;
        node.homeY = h.y;
        node.homeK = 0.4;
        node.r = 62;
        node.x = h.x;
        node.y = h.y;
      }
    });
    people.forEach(p => {
      const lp = pos.get(p.id);
      if (lp) add(p.id, p.batch === "Faculty" ? "faculty" : "person", lp.x, lp.y);
    });
    const hubCount = new Map(hubs.map(h => [h.id, h.count]));
    const links: SimLink[] = segments.map(sg =>
      sg.bridge
        ? { a: sg.a, b: sg.b, len: 220, k: 0.012 }
        : {
            a: sg.a,
            b: sg.b,
            len: root === "section" ? Math.min(200, 60 + (hubCount.get(sg.a) ?? 6) * 7) : Math.min(240, 70 + (hubCount.get(sg.a) ?? 6) * 9),
            k: 0.1,
          }
    );
    const next = new ForceSim(nodes, links, compact ? 0.45 : 1);
    if (prev) {
      prev.w && (next.w = prev.w);
      prev.h && (next.h = prev.h);
      next.alpha = 0.35;
    }
    return next;
  }, [sig, root, compact]);
  simRef.current = sim;
  const nodeEls = useRef(new Map<string, HTMLElement>());
  const lineEls = useRef(new Map<number, SVGElement>());
  const wake = useRef<() => void>(() => {});
  const nodeDrag = useRef<{ id: string; pid: number; sx: number; sy: number; moved: boolean } | null>(null);

  const place = (id: string) => {
    const n = sim.byId.get(id);
    if (!n) return null;
    return { x: 50 + (n.x - 50) * zoom + pan.x, y: 50 + (n.y - 50) * zoom + pan.y };
  };
  const personById = useMemo(
    () => Object.fromEntries(people.map(p => [p.id, p])),
    [people]
  );
  const hubById = useMemo(() => Object.fromEntries(hubs.map(h => [h.id, h])), [hubs]);

  const q = query.trim().toLowerCase();
  const visibleIds = useMemo(() => {
    const ids = new Set<string>();
    people.forEach(p => {
      if (!q || `${p.name} ${p.batch} ${p.section}`.toLowerCase().includes(q)) ids.add(p.id);
    });
    return ids;
  }, [people, q]);
  const visibleHubs = hubs.filter(h => !q || h.members.some(id => visibleIds.has(id)));
  const visibleHubIds = new Set(visibleHubs.map(h => h.id));
  const filtered = people.filter(p => visibleIds.has(p.id) && pos.has(p.id));

  const adj = useMemo(() => {
    const m = new Map<string, Set<string>>();
    const add = (x: string, y: string) => m.set(x, (m.get(x) ?? new Set()).add(y));
    segments.forEach(s => {
      add(s.a, s.b);
      add(s.b, s.a);
    });
    return m;
  }, [segments]);

  // highlighted set: the selected person (or group), its group, and its adviser links
  const connected = useMemo(() => {
    const set = new Set<string>();
    if (!selected) return set;
    set.add(selected);
    (adj.get(selected) ?? new Set<string>()).forEach(id => {
      set.add(id);
      if (id.startsWith("hub:")) (adj.get(id) ?? new Set<string>()).forEach(m => set.add(m));
    });
    return set;
  }, [selected, adj]);

  const reset = () => {
    setQuery("");
    setSelected(null);
  };
  const rootLabel = root === "batch" ? "Batch" : "Section";

  /** Writes simulation positions straight into the DOM, so animation never waits on React. */
  const paint = () => {
    const { zoom: z, pan: pn } = view.current;
    const at = (id: string) => {
      const n = sim.byId.get(id);
      return n ? { x: 50 + (n.x - 50) * z + pn.x, y: 50 + (n.y - 50) * z + pn.y } : null;
    };
    nodeEls.current.forEach((el, id) => {
      const p = at(id);
      if (!p) return;
      el.style.left = `${p.x}%`;
      el.style.top = `${p.y}%`;
    });
    lineEls.current.forEach((el, i) => {
      const sg = segments[i];
      const a = sg && at(sg.a);
      const b = sg && at(sg.b);
      if (!a || !b) return;
      if (sg.bridge) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const bend = bends.get(i) ?? 6;
        const cx = (a.x + b.x) / 2 + (-dy / len) * bend;
        const cy = (a.y + b.y) / 2 + (dx / len) * bend;
        el.setAttribute("d", `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`);
      } else {
        el.setAttribute("x1", String(a.x));
        el.setAttribute("y1", String(a.y));
        el.setAttribute("x2", String(b.x));
        el.setAttribute("y2", String(b.y));
      }
    });
  };

  // size the simulation to the canvas, run it until it eases to rest
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) {
        sim.w = r.width;
        sim.h = r.height;
      }
    };
    measure();
    const ro = new ResizeObserver(() => {
      measure();
      sim.reheat(0.25);
      wake.current();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [sim]);

  useEffect(() => {
    let raf = 0;
    let active = false;
    const frame = () => {
      sim.tick();
      paint();
      if (sim.settled) {
        active = false;
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    wake.current = () => {
      if (!active) {
        active = true;
        raf = requestAnimationFrame(frame);
      }
    };
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 0; i < 320; i++) sim.tick();
      paint();
    } else {
      wake.current();
    }
    return () => cancelAnimationFrame(raf);
  }, [sim]);

  /** Drag a person or a group around, Obsidian-style: its neighbours follow on their springs. */
  const dragProps = (id: string) => ({
    ref: (el: HTMLElement | null) => {
      if (el) nodeEls.current.set(id, el);
      else nodeEls.current.delete(id);
    },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (compact || e.button > 0) return;
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        /* a pointer that already ended: nothing to capture */
      }
      nodeDrag.current = { id, pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const d = nodeDrag.current;
      const el = canvasRef.current;
      const n = sim.byId.get(id);
      if (!d || d.pid !== e.pointerId || d.id !== id || !el || !n) return;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4) {
        d.moved = true;
        n.pinned = true;
        sim.alphaTarget = 0.3;
        sim.reheat(0.3);
        wake.current();
      }
      if (!d.moved) return;
      const r = el.getBoundingClientRect();
      const { zoom: z, pan: pn } = view.current;
      const xp = ((e.clientX - r.left) / r.width) * 100;
      const yp = ((e.clientY - r.top) / r.height) * 100;
      n.x = Math.max(3, Math.min(97, 50 + (xp - 50 - pn.x) / z));
      n.y = Math.max(5, Math.min(90, 50 + (yp - 50 - pn.y) / z));
      paint();
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => endNodeDrag(e, id),
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => endNodeDrag(e, id),
  });
  const endNodeDrag = (e: React.PointerEvent<HTMLElement>, id: string) => {
    const d = nodeDrag.current;
    if (!d || d.pid !== e.pointerId || d.id !== id) return;
    nodeDrag.current = null;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      /* already released */
    }
    const n = sim.byId.get(id);
    if (n) n.pinned = false;
    sim.alphaTarget = 0;
    if (d.moved) {
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 0);
      sim.reheat(0.3);
      wake.current();
    }
  };
  const selectedHub = selected ? hubById[selected] : undefined;

  return (
    <div
      ref={wrapRef}
      className={`network-wrap ${compact ? "network-compact" : ""} ${fullscreen ? "network-fullscreen" : ""}`}
    >
      {!compact && (
        <div className="network-toolbar">
          <label className="network-find">
            <Search size={16} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={`Find by name or ${rootLabel.toLowerCase()}…`}
            />
          </label>
          <div className="network-tools">
            <button title="Zoom out" onClick={() => zoomTo(zoom / 1.25)}>
              <Minus size={16} />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button title="Zoom in" onClick={() => zoomTo(zoom * 1.25)}>
              <Plus size={16} />
            </button>
            <button title="Reset view" onClick={resetView}>
              <LocateFixed size={16} />
            </button>
            <i />
            <button
              title={fullscreen ? "Exit full screen (Esc)" : "View full screen"}
              aria-label={fullscreen ? "Exit full screen" : "View full screen"}
              onClick={() => (fullscreen ? exitFullscreen() : enterFullscreen())}
            >
              {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
        </div>
      )}
      <div
        ref={canvasRef}
        className={`network-canvas ${compact ? "" : "pannable"} ${panning ? "is-panning" : ""}`}
        style={{ "--graph-zoom": zoom } as React.CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
      >
        {compact && (
          <button
            className="graph-expand"
            title="View full screen"
            aria-label="View full screen"
            onPointerDown={e => e.stopPropagation()}
            onClick={enterFullscreen}
          >
            <Maximize2 size={14} /> Full screen
          </button>
        )}
        <svg
          className="graph-lines"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-label={`${rootLabel} connection lines`}
        >
          {segments.map((s, i) => {
            const a = place(s.a);
            const b = place(s.b);
            const aVisible = s.a.startsWith("hub:") ? visibleHubIds.has(s.a) : visibleIds.has(s.a);
            const bVisible = s.b.startsWith("hub:") ? visibleHubIds.has(s.b) : visibleIds.has(s.b);
            if (!a || !b || !aVisible || !bVisible) return null;
            const hot = selected && connected.has(s.a) && connected.has(s.b);
            if (s.bridge) {
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const bend = bends.get(i) ?? 6;
              const cx = (a.x + b.x) / 2 + (-dy / len) * bend;
              const cy = (a.y + b.y) / 2 + (dx / len) * bend;
              return (
                <path
                  key={i}
                  ref={el => {
                    if (el) lineEls.current.set(i, el);
                    else lineEls.current.delete(i);
                  }}
                  d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`}
                  className={`line-bridge ${hot ? "line-highlight" : ""}`}
                />
              );
            }
            return (
              <line
                key={i}
                ref={el => {
                  if (el) lineEls.current.set(i, el);
                  else lineEls.current.delete(i);
                }}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={hot ? "line-highlight" : ""}
              />
            );
          })}
        </svg>

        {visibleHubs.map(h => {
          const p = place(h.id)!;
          const isSelected = selected === h.id;
          return (
            <button
              key={h.id}
              className={`graph-hub ${root === "section" ? "hub-rect" : ""} ${h.label === NO_SECTION ? "hub-unspecified" : ""} ${isSelected ? "hub-selected" : ""} ${selected && !connected.has(h.id) ? "node-dim" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              {...dragProps(h.id)}
              onClick={() => pick(h.id)}
              title={`${hubLabel(h.label)} · ${h.count} ${h.count === 1 ? "person" : "people"}`}
              aria-label={`${rootLabel} ${hubLabel(h.label)}, ${h.count} ${h.count === 1 ? "person" : "people"}`}
            >
              {root === "section" ? (
                <span className="hub-name">{hubLabel(h.label)}</span>
              ) : (
                <span className="hub-abbr">{h.abbr}</span>
              )}
              <small className="hub-count">{h.count}</small>
            </button>
          );
        })}

        {filtered.map(person => {
          const p = place(person.id)!;
          const isSelected = selected === person.id;
          return (
            <button
              key={person.id}
              className={`graph-node ${person.batch === "Faculty" ? "faculty-node" : ""} ${isSelected ? "node-selected" : ""} ${selected && !connected.has(person.id) ? "node-dim" : ""} ${person.memorial ? "memorial-node" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              {...dragProps(person.id)}
              onClick={() => pick(person.id)}
              aria-label={`Select ${person.name}`}
            >
              <span className="node-avatar">
                <img src={person.image} alt="" />
              </span>
              <span className="node-label">
                {person.batch === "Faculty" ? person.name : person.name.split(" ")[0]}
                {person.memorial && <small>✦</small>}
              </span>
              {person.department && <span className="node-bridge">{person.department}</span>}
            </button>
          );
        })}

        {!people.length && (
          <div className="graph-empty">
            <span>⌕</span>
            <b>No one is on the map yet.</b>
            <p>Add classmates from the directory to see them connected here.</p>
          </div>
        )}
        {!!people.length && !filtered.length && (
          <div className="graph-empty">
            <span>⌕</span>
            <b>No one matches “{query.trim()}”.</b>
            <p>Try a shorter name, or clear your search to see the whole map.</p>
            <button onClick={reset}>Clear search</button>
          </div>
        )}
      </div>
      <div className="graph-footer">
        <div className="graph-legend">
          <span>
            <i className={root === "section" ? "legend-hub legend-hub-rect" : "legend-hub"} />
            {rootLabel} (root)
          </span>
          {root === "section" && (
            <span>
              <i className="legend-unspecified" />
              Not specified
            </span>
          )}
          <span>
            <i className="legend-alumni" />
            Alumni
          </span>
          <span>
            <i className="legend-faculty" />
            Faculty &amp; staff
          </span>
          <span>
            <i className="legend-bridge-line" />
            Faculty bridge (adviser link)
          </span>
          <span>
            <i className="legend-memorial" />
            In memoriam
          </span>
        </div>
        {!compact && (
          <div className="graph-hint">Drag a dot to pull it · drag the background to move · Ctrl/⌘ + scroll to zoom</div>
        )}
      </div>
      {!compact && (
        <details className="graph-list-alt">
          <summary>View as a list instead of a map</summary>
          {(() => {
            const groups = new Map<string, Person[]>();
            people.forEach(p => {
              const key =
                p.batch === "Faculty"
                  ? "Faculty & staff"
                  : root === "batch"
                    ? p.batch
                    : p.section && p.section !== "Unlisted"
                      ? p.section
                      : "Not specified";
              groups.set(key, [...(groups.get(key) ?? []), p]);
            });
            return Array.from(groups.entries()).map(([label, list]) => (
              <section key={label}>
                <h3>
                  {label} <small>{list.length}</small>
                </h3>
                <ul>
                  {list.map(p => (
                    <li key={p.id}>
                      {onOpenProfile ? (
                        <button onClick={() => onOpenProfile(p.id)}>{p.name}</button>
                      ) : (
                        p.name
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ));
          })()}
        </details>
      )}
      {selected && (personById[selected] || selectedHub) && (
        <div className="graph-selection">
          {selectedHub ? (
            <div>
              <b>{hubLabel(selectedHub.label)}</b>
              <small>
                {selectedHub.count} {selectedHub.count === 1 ? "person" : "people"} in this{" "}
                {rootLabel.toLowerCase()}
              </small>
            </div>
          ) : (
            <>
              <img src={personById[selected].image} alt="" />
              <div>
                <b>{personById[selected].name}</b>
                <small>
                  {personById[selected].role} · {personById[selected].batch}
                  {personById[selected].section && personById[selected].section !== "Unlisted"
                    ? ` · ${personById[selected].section}`
                    : ""}
                </small>
              </div>
            </>
          )}
          {onOpenProfile && selected && !selectedHub && !selected.startsWith("member:") && (
            <button className="graph-view-profile" onClick={() => onOpenProfile(selected)}>
              View profile
            </button>
          )}
          <button onClick={() => setSelected(null)} aria-label="Close connection summary">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
