import { useMemo, useState } from "react";
import { Maximize2, Minus, Plus, Search, X } from "lucide-react";
import type { Person } from "@/data/types";

type Point = { id: string; x: number; y: number };

/** Lay people out on a ring (y/x as percentages of the canvas). */
function layout(people: Person[]): Point[] {
  const n = people.length;
  if (n === 1) return [{ id: people[0].id, x: 50, y: 50 }];
  return people.map((p, i) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    return {
      id: p.id,
      x: 50 + Math.cos(angle) * 38,
      y: 50 + Math.sin(angle) * 36,
    };
  });
}

/** Connect people in the same batch, and people to their named mentor. */
function links(people: Person[]): Array<[number, number]> {
  const out = new Set<string>();
  const add = (a: number, b: number) => {
    if (a !== b) out.add(a < b ? `${a}-${b}` : `${b}-${a}`);
  };
  const byBatch = new Map<string, number[]>();
  people.forEach((p, i) => {
    byBatch.set(p.batch, [...(byBatch.get(p.batch) ?? []), i]);
    if (p.mentor) {
      const m = people.findIndex(
        q => q.name.toLowerCase() === p.mentor!.trim().toLowerCase()
      );
      if (m >= 0) add(i, m);
    }
  });
  byBatch.forEach(group => {
    for (let i = 1; i < group.length; i++) add(group[0], group[i]);
  });
  return Array.from(out).map(k => k.split("-").map(Number) as [number, number]);
}

export default function NetworkGraph({
  compact = false,
  people,
}: {
  compact?: boolean;
  people: Person[];
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const points = useMemo(() => layout(people), [people]);
  const lines = useMemo(() => links(people), [people]);
  const personById = useMemo(
    () => Object.fromEntries(people.map(p => [p.id, p])),
    [people]
  );
  const filtered = useMemo(
    () =>
      points.filter(p => {
        if (!query.trim()) return true;
        const person = personById[p.id];
        return (
          person?.name.toLowerCase().includes(query.toLowerCase()) ||
          person?.batch.toLowerCase().includes(query.toLowerCase())
        );
      }),
    [query, points, personById]
  );
  const visibleIds = new Set(filtered.map(p => p.id));
  const visibleLines = lines.filter(
    ([a, b]) => visibleIds.has(points[a].id) && visibleIds.has(points[b].id)
  );
  const selectedIndex = points.findIndex(p => p.id === selected);
  const connected =
    selectedIndex < 0
      ? new Set<string>()
      : new Set(
          lines
            .filter(([a, b]) => a === selectedIndex || b === selectedIndex)
            .flatMap(([a, b]) => [points[a].id, points[b].id])
        );
  const reset = () => {
    setQuery("");
    setSelected(null);
  };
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
              placeholder="Find alumnus..."
            />
          </label>
          <div className="network-tools">
            <button
              title="Zoom out"
              onClick={() => setZoom(z => Math.max(0.7, z - 0.15))}
            >
              <Minus size={16} />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button
              title="Zoom in"
              onClick={() => setZoom(z => Math.min(1.5, z + 0.15))}
            >
              <Plus size={16} />
            </button>
            <i />
            <button
              title="Toggle fullscreen"
              onClick={() => setFullscreen(!fullscreen)}
            >
              {fullscreen ? <X size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
        </div>
      )}
      <div
        className="network-canvas"
        style={{ "--graph-zoom": zoom } as React.CSSProperties}
      >
        <svg
          className="graph-lines"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-label="Alumni connection lines"
        >
          {visibleLines.map(([a, b], i) => (
            <line
              key={i}
              x1={points[a].x}
              y1={points[a].y}
              x2={points[b].x}
              y2={points[b].y}
              className={
                selected &&
                connected.has(points[a].id) &&
                connected.has(points[b].id)
                  ? "line-highlight"
                  : ""
              }
            />
          ))}
        </svg>
        {filtered.map(p => {
          const person = personById[p.id];
          if (!person) return null;
          const isSelected = selected === p.id;
          return (
            <button
              key={p.id}
              className={`graph-node ${isSelected ? "node-selected" : ""} ${selected && !connected.has(p.id) ? "node-dim" : ""} ${person.memorial ? "memorial-node" : ""}`}
              style={{
                left: `${50 + (p.x - 50) * zoom}%`,
                top: `${50 + (p.y - 50) * zoom}%`,
              }}
              onClick={() => setSelected(isSelected ? null : p.id)}
              aria-label={`Select ${person.name}`}
            >
              <span className="node-avatar">
                <img src={person.image} alt="" />
              </span>
              <span className="node-label">
                {person.name.split(" ")[0]}
                {person.memorial && <small>✦</small>}
              </span>
              {person.department && (
                <span className="node-bridge">Faculty bridge</span>
              )}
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
            <b>No classmates by that name yet.</b>
            <p>
              Try a shorter name or clear your search to see the whole
              community.
            </p>
            <button onClick={reset}>Clear search</button>
          </div>
        )}
        <div className="graph-legend">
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
      {selected && personById[selected] && (
        <div className="graph-selection">
          <img src={personById[selected].image} alt="" />
          <div>
            <b>{personById[selected].name}</b>
            <small>
              {personById[selected].role} · {personById[selected].batch}
            </small>
          </div>
          <button
            onClick={() => setSelected(null)}
            aria-label="Close connection summary"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
