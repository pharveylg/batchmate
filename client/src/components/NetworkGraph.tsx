import { useMemo, useState } from "react";
import { Maximize2, Minus, Plus, Search, X } from "lucide-react";
import type { Person } from "@/data/types";
import { sameName } from "@/lib/names";

type Point = { id: string; x: number; y: number };
type Hub = { id: string; label: string; count: number; x: number; y: number; members: string[] };
type Segment = { a: string; b: string };

/** How people are grouped: the "root" of the map. */
export type MapRoot = "batch" | "section";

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

  keys.forEach((key, gi) => {
    let cx = 50;
    let cy = 44;
    if (n === 2) {
      cx = gi === 0 ? 29 : 71;
    } else if (n >= 3) {
      const ang = (gi / n) * Math.PI * 2 - Math.PI / 2;
      cx = 50 + Math.cos(ang) * 31;
      cy = 42 + Math.sin(ang) * 26;
    }
    const members = [...(groups.get(key) ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    const hubId = `hub:${root}:${key}`;
    hubs.push({ id: hubId, label: key, count: members.length, x: cx, y: cy, members: members.map(m => m.id) });

    const perRing = 10;
    const base = n === 1 ? 18 : n === 2 ? 15 : 11;
    members.forEach((p, i) => {
      const ring = Math.floor(i / perRing);
      const inRing = Math.min(perRing, members.length - ring * perRing);
      const idx = i - ring * perRing;
      const r = base + ring * (n === 1 ? 9 : 6);
      const ang = (idx / inRing) * Math.PI * 2 - Math.PI / 2 + ring * 0.4;
      pos.set(p.id, {
        id: p.id,
        x: Math.min(94, Math.max(6, cx + Math.cos(ang) * r)),
        y: Math.min(86, Math.max(9, cy + Math.sin(ang) * r * 1.5)),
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
    if (m) segments.push({ a: p.id, b: m.id });
  });

  return { pos, hubs, segments };
}

export default function NetworkGraph({
  compact = false,
  people,
  root = "batch",
}: {
  compact?: boolean;
  people: Person[];
  root?: MapRoot;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const { pos, hubs, segments } = useMemo(() => layoutRooted(people, root), [people, root]);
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

  const place = (id: string) => {
    const p = pos.get(id) ?? hubById[id];
    if (!p) return null;
    return { x: 50 + (p.x - 50) * zoom, y: 50 + (p.y - 50) * zoom };
  };
  const reset = () => {
    setQuery("");
    setSelected(null);
  };
  const rootLabel = root === "batch" ? "Batch" : "Section";
  const selectedHub = selected ? hubById[selected] : undefined;

  return (
    <div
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
            <button title="Zoom out" onClick={() => setZoom(z => Math.max(0.7, z - 0.15))}>
              <Minus size={16} />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button title="Zoom in" onClick={() => setZoom(z => Math.min(1.5, z + 0.15))}>
              <Plus size={16} />
            </button>
            <i />
            <button title="Toggle fullscreen" onClick={() => setFullscreen(!fullscreen)}>
              {fullscreen ? <X size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
        </div>
      )}
      <div className="network-canvas" style={{ "--graph-zoom": zoom } as React.CSSProperties}>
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
            return (
              <line
                key={i}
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
              className={`graph-hub ${isSelected ? "hub-selected" : ""} ${selected && !connected.has(h.id) ? "node-dim" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              onClick={() => setSelected(isSelected ? null : h.id)}
              aria-label={`${rootLabel} ${h.label}, ${h.count} ${h.count === 1 ? "person" : "people"}`}
            >
              <b>{h.label}</b>
              <small>{h.count}</small>
            </button>
          );
        })}

        {filtered.map(person => {
          const p = place(person.id)!;
          const isSelected = selected === person.id;
          return (
            <button
              key={person.id}
              className={`graph-node ${isSelected ? "node-selected" : ""} ${selected && !connected.has(person.id) ? "node-dim" : ""} ${person.memorial ? "memorial-node" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              onClick={() => setSelected(isSelected ? null : person.id)}
              aria-label={`Select ${person.name}`}
            >
              <span className="node-avatar">
                <img src={person.image} alt="" />
              </span>
              <span className="node-label">
                {person.name.split(" ")[0]}
                {person.memorial && <small>✦</small>}
              </span>
              {person.department && <span className="node-bridge">Faculty bridge</span>}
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
        <div className="graph-legend">
          <span>
            <i className="legend-hub" />
            {rootLabel} (root)
          </span>
          <span>
            <i className="legend-alumni" />
            Alumni
          </span>
          <span>
            <i className="legend-faculty" />
            Faculty bridge
          </span>
          <span>
            <i className="legend-memorial" />
            In memoriam
          </span>
        </div>
      </div>
      {selected && (personById[selected] || selectedHub) && (
        <div className="graph-selection">
          {selectedHub ? (
            <div>
              <b>{selectedHub.label}</b>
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
          <button onClick={() => setSelected(null)} aria-label="Close connection summary">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
