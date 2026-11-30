import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  MapPin,
  Plus,
  Shirt,
  Trash2,
  UsersRound,
} from "lucide-react";
import { ReunionForm } from "@/components/ReunionForm";
import {
  type Reunion,
  type Rsvp,
  daysUntil,
  emptyReunion,
  formatDate,
  headcount,
  money,
  newId,
} from "@/data/reunion";
import type { Space } from "@/data/types";
import "./reunion.css";

export default function Homecoming({
  header,
  spacesData,
  reunions,
  setReunion,
  navigate,
}: {
  header: ReactNode;
  spacesData: Space[];
  reunions: Record<string, Reunion>;
  setReunion: (spaceName: string, next: Reunion | null) => void;
  navigate: (path: string) => void;
}) {
  const [selected, setSelected] = useState<string>("");
  const [editing, setEditing] = useState(false);
  const spaceName =
    spacesData.find(s => s.name === selected)?.name ?? spacesData[0]?.name ?? "";
  const reunion = spaceName ? reunions[spaceName] : undefined;

  if (!spacesData.length) {
    return (
      <div>
        {header}
        <div className="empty-state">
          <h3>Create a batch space first.</h3>
          <p>A homecoming belongs to a batch or chapter space.</p>
          <button className="button-primary" onClick={() => navigate("/spaces")}>
            Go to batch spaces <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="homecoming-page">
      {header}
      <div className="homecoming-space-pick">
        <label>
          BATCH OR CHAPTER
          <select
            value={spaceName}
            onChange={e => {
              setSelected(e.target.value);
              setEditing(false);
            }}
          >
            {spacesData.map(s => (
              <option key={s.name}>{s.name}</option>
            ))}
          </select>
        </label>
      </div>

      {!reunion || editing ? (
        <section className="home-panel homecoming-form-panel">
          <span className="eyebrow">
            {reunion ? "EDIT EVENT" : "NO HOMECOMING YET"}
          </span>
          <h2>
            {reunion
              ? "Update the event details."
              : `Plan a homecoming for ${spaceName}.`}
          </h2>
          <ReunionForm
            initial={reunion ?? emptyReunion(`${spaceName} Homecoming`)}
            submitLabel={reunion ? "Save changes" : "Create homecoming"}
            onSave={next => {
              setReunion(spaceName, next);
              setEditing(false);
            }}
            onCancel={reunion ? () => setEditing(false) : undefined}
          />
        </section>
      ) : (
        <Event
          spaceName={spaceName}
          reunion={reunion}
          onEdit={() => setEditing(true)}
          onChange={next => setReunion(spaceName, next)}
          navigate={navigate}
        />
      )}
    </div>
  );
}

function Event({
  spaceName,
  reunion,
  onEdit,
  onChange,
  navigate,
}: {
  spaceName: string;
  reunion: Reunion;
  onEdit: () => void;
  onChange: (next: Reunion) => void;
  navigate: (path: string) => void;
}) {
  const days = daysUntil(reunion.date);
  const going = headcount(reunion);
  const maybe = reunion.rsvps.filter(r => r.status === "maybe").length;
  const declined = reunion.rsvps.filter(r => r.status === "declined").length;
  const full = reunion.capacity > 0 && going >= reunion.capacity;
  const deadlinePassed =
    reunion.rsvpDeadline !== "" && (daysUntil(reunion.rsvpDeadline) ?? 0) < 0;

  const setRsvps = (rsvps: Rsvp[]) => onChange({ ...reunion, rsvps });

  return (
    <>
      <section className="homecoming-hero-plain">
        <div>
          <span className="eyebrow">{spaceName.toUpperCase()}</span>
          <h2>{reunion.title}</h2>
          {reunion.description && <p>{reunion.description}</p>}
        </div>
        <div className="countdown-card">
          <small>
            {days === null
              ? "DATE NOT SET"
              : days > 0
                ? "DAYS TO GO"
                : days === 0
                  ? "TODAY"
                  : "EVENT DATE PASSED"}
          </small>
          <b>{days !== null && days > 0 ? days : days === 0 ? "🎉" : "—"}</b>
        </div>
      </section>

      <div className="homecoming-detail-grid">
        <section className="home-panel event-info">
          <span className="eyebrow">THE EVENT, AT A GLANCE</span>
          <div className="event-detail-list">
            <div>
              <span>
                <CalendarDays size={16} />
              </span>
              <div>
                <small>WHEN</small>
                <b>{formatDate(reunion.date, reunion.time)}</b>
                {reunion.rsvpDeadline && (
                  <small>RSVP by {formatDate(reunion.rsvpDeadline)}</small>
                )}
              </div>
            </div>
            <div>
              <span>
                <MapPin size={16} />
              </span>
              <div>
                <small>WHERE</small>
                <b>{reunion.venue || "Venue to be announced"}</b>
                {reunion.address && <small>{reunion.address}</small>}
              </div>
            </div>
            <div>
              <span>
                <UsersRound size={16} />
              </span>
              <div>
                <small>ATTENDING</small>
                <b>
                  {going}
                  {reunion.capacity ? ` of ${reunion.capacity}` : ""} people
                </b>
                <small>
                  {reunion.ticketPrice
                    ? `${money(reunion.ticketPrice)} per person`
                    : "Free to attend"}
                </small>
              </div>
            </div>
            {reunion.dressCode && (
              <div>
                <span>
                  <Shirt size={16} />
                </span>
                <div>
                  <small>DRESS CODE</small>
                  <b>{reunion.dressCode}</b>
                </div>
              </div>
            )}
          </div>
          {reunion.contact && (
            <p className="planner-note">Organizer: {reunion.contact}</p>
          )}
          <div className="planner-actions">
            <button className="button-secondary" onClick={onEdit}>
              Edit event details
            </button>
            <button
              className="button-secondary"
              onClick={() =>
                navigate(`/b/${spaceName.toLowerCase().replaceAll(" ", "-")}`)
              }
            >
              Open reunion planning
            </button>
          </div>
        </section>

        <section className="home-panel rsvp-tracker">
          <span className="eyebrow">RSVP TRACKER</span>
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
            {reunion.capacity > 0 && (
              <div>
                <b>{Math.max(0, reunion.capacity - going)}</b>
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
              const form = event.currentTarget;
              const f = new FormData(form);
              const name = String(f.get("name") ?? "").trim();
              if (!name) return;
              const status = String(f.get("status")) as Rsvp["status"];
              const existing = reunion.rsvps.find(
                r => r.name.toLowerCase() === name.toLowerCase()
              );
              const entry: Rsvp = {
                id: existing?.id ?? newId(),
                name,
                status,
                guests: Math.max(0, Math.floor(Number(f.get("guests")) || 0)),
                note: String(f.get("note") ?? "").trim() || undefined,
              };
              setRsvps(
                existing
                  ? reunion.rsvps.map(r => (r.id === existing.id ? entry : r))
                  : [...reunion.rsvps, entry]
              );
              form.reset();
            }}
          >
            <input name="name" required placeholder="Guest name" />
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
            <button className="button-primary" type="submit">
              <Plus size={15} /> Record RSVP
            </button>
          </form>
          {!reunion.rsvps.length ? (
            <p className="planner-empty">No RSVPs recorded yet.</p>
          ) : (
            <ul className="rsvp-list">
              {reunion.rsvps.map(r => (
                <li key={r.id}>
                  <div>
                    <b>{r.name}</b>
                    <small>
                      {r.guests > 0 ? `+${r.guests} guest${r.guests > 1 ? "s" : ""}` : "Solo"}
                      {r.note ? ` · ${r.note}` : ""}
                    </small>
                  </div>
                  <select
                    value={r.status}
                    aria-label={`Response for ${r.name}`}
                    onChange={e =>
                      setRsvps(
                        reunion.rsvps.map(x =>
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
                    onClick={() =>
                      setRsvps(reunion.rsvps.filter(x => x.id !== r.id))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {reunion.projectNote && (
        <section className="announcement-card">
          <span className="announcement-icon">✳</span>
          <div>
            <span className="eyebrow">BATCH PROJECT OR SCHOLARSHIP</span>
            <p>{reunion.projectNote}</p>
          </div>
          <Check size={18} className="announcement-check" />
        </section>
      )}
    </>
  );
}
