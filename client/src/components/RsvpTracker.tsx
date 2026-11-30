import { useMemo, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { type Rsvp, daysUntil, newId } from "@/data/reunion";
import type { Person } from "@/data/types";
import "@/pages/reunion.css";

/** Pick one registered alum from the directory. Free-text names are not accepted. */
function AlumPicker({
  alumni,
  value,
  onChange,
}: {
  alumni: Person[];
  value: Person | null;
  onChange: (person: Person | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alumni
      .filter(p => !q || `${p.name} ${p.nickname}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [alumni, query]);

  if (value) {
    return (
      <div className="alum-chip">
        <img src={value.image} alt="" />
        <span>
          <b>{value.name}</b>
          <small>{value.batch}</small>
        </span>
        <button type="button" aria-label="Choose a different alum" onClick={() => onChange(null)}>
          <X size={14} />
        </button>
      </div>
    );
  }
  return (
    <div className="name-combobox alum-picker">
      <input
        value={query}
        placeholder="Search registered alumni…"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        onChange={e => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
      />
      {open && (
        <ul className="name-combobox-list" role="listbox">
          {matches.map(p => (
            <li
              key={p.id}
              role="option"
              aria-selected={false}
              onMouseDown={e => {
                e.preventDefault();
                onChange(p);
                setQuery("");
                setOpen(false);
              }}
            >
              <img src={p.image} alt="" />
              <span>
                <b>{p.name}</b>
                <small>{p.batch}</small>
              </span>
            </li>
          ))}
          {!matches.length && (
            <li className="name-combobox-new" role="presentation">
              {alumni.length
                ? "No registered alum matches. Add them from the directory first."
                : "No alumni are registered yet. Add them from the directory first."}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

export function RsvpTracker({
  alumni,
  rsvps,
  capacity,
  rsvpDeadline,
  onChange,
}: {
  alumni: Person[];
  rsvps: Rsvp[];
  capacity: number;
  rsvpDeadline: string;
  onChange: (next: Rsvp[]) => void;
}) {
  const [picked, setPicked] = useState<Person | null>(null);
  const going = rsvps
    .filter(r => r.status === "going")
    .reduce((s, r) => s + 1 + Math.max(0, r.guests), 0);
  const maybe = rsvps.filter(r => r.status === "maybe").length;
  const declined = rsvps.filter(r => r.status === "declined").length;
  const full = capacity > 0 && going >= capacity;
  const deadlinePassed =
    rsvpDeadline !== "" && (daysUntil(rsvpDeadline) ?? 0) < 0;

  return (
    <div className="rsvp-tracker-body">
      <div className="rsvp-counts">
        <div>
          <b>{going}</b>
          <small>going</small>
        </div>
        <div>
          <b>{maybe}</b>
          <small>maybe</small>
        </div>
        <div>
          <b>{declined}</b>
          <small>can’t make it</small>
        </div>
        {capacity > 0 && (
          <div>
            <b>{Math.max(0, capacity - going)}</b>
            <small>seats left</small>
          </div>
        )}
      </div>
      {(full || deadlinePassed) && (
        <p className="rsvp-warning">
          {full ? "Capacity reached. " : ""}
          {deadlinePassed ? "The RSVP deadline has passed." : ""}
        </p>
      )}
      <form
        className="rsvp-form"
        onSubmit={event => {
          event.preventDefault();
          if (!picked) return;
          const form = event.currentTarget;
          const f = new FormData(form);
          const existing = rsvps.find(r => r.personId === picked.id);
          const entry: Rsvp = {
            id: existing?.id ?? newId(),
            personId: picked.id,
            name: picked.name,
            status: String(f.get("status")) as Rsvp["status"],
            guests: Math.max(0, Math.floor(Number(f.get("guests")) || 0)),
            note: String(f.get("note") ?? "").trim() || undefined,
          };
          onChange(
            existing
              ? rsvps.map(r => (r.id === existing.id ? entry : r))
              : [...rsvps, entry]
          );
          setPicked(null);
          form.reset();
        }}
      >
        <div className="rsvp-form-alum">
          <AlumPicker alumni={alumni} value={picked} onChange={setPicked} />
        </div>
        <select name="status" defaultValue="going" aria-label="Response">
          <option value="going">Going</option>
          <option value="maybe">Maybe</option>
          <option value="declined">Can’t make it</option>
        </select>
        <input
          name="guests"
          type="number"
          min="0"
          step="1"
          placeholder="+ guests"
          aria-label="Additional guests"
        />
        <input name="note" placeholder="Note (e.g. dietary needs)" />
        <button className="button-primary" type="submit" disabled={!picked}>
          <Plus size={15} /> Record RSVP
        </button>
      </form>
      {!rsvps.length ? (
        <p className="planner-empty">No RSVPs recorded yet.</p>
      ) : (
        <ul className="rsvp-list">
          {rsvps.map(r => {
            const alum = alumni.find(a => a.id === r.personId);
            return (
              <li key={r.id}>
                {alum && <img className="rsvp-avatar" src={alum.image} alt="" />}
                <div>
                  <b>{r.name}</b>
                  <small>
                    {alum ? `${alum.batch} · ` : ""}
                    {r.guests > 0
                      ? `+${r.guests} guest${r.guests > 1 ? "s" : ""}`
                      : "Solo"}
                    {r.note ? ` · ${r.note}` : ""}
                  </small>
                </div>
                <select
                  value={r.status}
                  aria-label={`Response for ${r.name}`}
                  onChange={e =>
                    onChange(
                      rsvps.map(x =>
                        x.id === r.id
                          ? { ...x, status: e.target.value as Rsvp["status"] }
                          : x
                      )
                    )
                  }
                >
                  <option value="going">Going</option>
                  <option value="maybe">Maybe</option>
                  <option value="declined">Can’t make it</option>
                </select>
                <button
                  className="icon-only"
                  aria-label={`Remove ${r.name}`}
                  onClick={() => onChange(rsvps.filter(x => x.id !== r.id))}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
