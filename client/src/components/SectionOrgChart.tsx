import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, X } from "lucide-react";
import type { Person } from "@/data/types";
import { normalizeName } from "@/lib/names";

const NOT_SPECIFIED = "Not specified";

type Column = { key: string; label: string; unspecified: boolean; people: Person[] };

/** Groups people by section. "Rose", "rose" and "Rose " are one section. Not specified goes last. */
function buildColumns(people: Person[]): Column[] {
  const groups = new Map<string, { names: Map<string, number>; people: Person[] }>();
  people.forEach(p => {
    const raw = (p.section ?? "").trim();
    const named = raw && raw !== "Unlisted" && normalizeName(raw) !== "";
    const key = named ? normalizeName(raw) : "";
    const g = groups.get(key) ?? { names: new Map<string, number>(), people: [] };
    if (named) g.names.set(raw, (g.names.get(raw) ?? 0) + 1);
    g.people.push(p);
    groups.set(key, g);
  });
  const cols: Column[] = Array.from(groups.entries()).map(([key, g]) => ({
    key: key || "__none",
    label: key
      ? Array.from(g.names.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0]
      : NOT_SPECIFIED,
    unspecified: !key,
    people: [...g.people].sort((a, b) => a.name.localeCompare(b.name)),
  }));
  return cols.sort((a, b) =>
    a.unspecified === b.unspecified ? a.label.localeCompare(b.label) : a.unspecified ? 1 : -1
  );
}

/**
 * A fixed organisation-style chart of a batch space: the batch on top, its sections in a row
 * beneath it, and each section's members listed under their section. No dragging or zooming.
 */
export function SectionOrgChart({
  people,
  rootLabel,
  onOpenProfile,
}: {
  people: Person[];
  rootLabel: string;
  /** Opens a profile; members who haven't made one yet aren't clickable. */
  onOpenProfile?: (personId: string) => void;
}) {
  const columns = useMemo(() => buildColumns(people), [people]);
  /** A member who has not made a profile yet: shown in a small card instead of a profile. */
  const [noProfile, setNoProfile] = useState<Person | null>(null);

  // Full screen: the browser's real full screen where it exists, a full-window layer where it doesn't (e.g. iPhone Safari)
  const [fullscreen, setFullscreen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".org-noprofile")) exitFullscreen();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [fullscreen]);

  if (!people.length) {
    return <p className="planner-empty">No one is in this space yet.</p>;
  }

  return (
    <div ref={wrapRef} className={`org-wrap ${fullscreen ? "org-fullscreen" : ""}`}>
      <div className="org-toolbar">
        <button
          className="org-fs-btn"
          onClick={() => (fullscreen ? exitFullscreen() : enterFullscreen())}
          aria-label={fullscreen ? "Exit full screen" : "View full screen"}
          title={fullscreen ? "Exit full screen (Esc)" : "View full screen"}
        >
          {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          {fullscreen ? "Exit full screen" : "Full screen"}
        </button>
      </div>
      <div className="org-canvas" role="group" aria-label={`${rootLabel} by section`}>
        <div className="org-inner">
          <div className="org-root">
            <span className="org-tile org-tile-root">
              <b>{rootLabel}</b>
              <small>{people.length}</small>
            </span>
          </div>
          <div className={`org-sections ${columns.length === 1 ? "org-single" : ""}`}>
            {columns.map(col => (
              <section className="org-col" key={col.key} aria-label={`${col.label}, ${col.people.length} members`}>
                <h4 className={`org-tile ${col.unspecified ? "org-tile-unspecified" : ""}`}>
                  <span className="org-tile-name">{col.label}</span>
                  <small>{col.people.length}</small>
                </h4>
                <ul className="org-members">
                  {col.people.map(p => {
                    const noProfile = p.id.startsWith("member:");
                    const inner = (
                      <>
                        <span className="org-avatar">
                          <img src={p.image} alt="" />
                        </span>
                        <span className="org-name">
                          {p.name}
                          {p.memorial && (
                            <span className="org-star" title="In memoriam" aria-label="In memoriam">
                              ✦
                            </span>
                          )}
                          {noProfile && <small>Profile not created yet</small>}
                        </span>
                      </>
                    );
                    return (
                      <li key={p.id}>
                        <button
                          className="org-card"
                          onClick={() => (noProfile ? setNoProfile(p) : onOpenProfile?.(p.id))}
                          title={noProfile ? "No profile yet" : "View profile"}
                        >
                          {inner}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
      {noProfile && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={e => e.target === e.currentTarget && setNoProfile(null)}
        >
          <section className="create-modal org-noprofile" role="dialog" aria-modal="true" aria-labelledby="org-noprofile-heading">
            <button className="modal-close" onClick={() => setNoProfile(null)} aria-label="Close">
              <X size={18} />
            </button>
            <span className="org-avatar org-avatar-lg">
              <img src={noProfile.image} alt="" />
            </span>
            <h2 id="org-noprofile-heading">{noProfile.name}</h2>
            <p>
              Member of {rootLabel}. They haven’t created their profile yet. Once they do, their details
              will appear here.
            </p>
          </section>
        </div>
      )}
      <div className="graph-footer">
        <div className="graph-legend">
          <span>
            <i className="legend-hub legend-hub-rect" />
            Section
          </span>
          {columns.some(c => c.unspecified) && (
            <span>
              <i className="legend-unspecified" />
              Not specified
            </span>
          )}
          <span>
            <b className="org-star-legend" aria-hidden="true">✦</b>
            In memoriam
          </span>
        </div>
        <div className="graph-hint">Select a name to open their profile.</div>
      </div>
    </div>
  );
}
