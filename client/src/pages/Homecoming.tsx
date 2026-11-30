import { useState, type ReactNode } from "react";
import { CalendarDays, Check, MapPin, Shirt, UsersRound } from "lucide-react";
import { ReunionForm } from "@/components/ReunionForm";
import { RsvpTracker } from "@/components/RsvpTracker";
import {
  type Reunion,
  daysUntil,
  emptyReunion,
  formatDate,
  headcount,
  money,
} from "@/data/reunion";
import type { Person } from "@/data/types";
import "./reunion.css";

/** School-sponsored homecoming: one school-wide event with an alumni RSVP tracker. */
export default function Homecoming({
  header,
  homecoming,
  setHomecoming,
  peopleData,
}: {
  header: ReactNode;
  homecoming: Reunion | null;
  setHomecoming: (next: Reunion | null) => void;
  peopleData: Person[];
}) {
  const [editing, setEditing] = useState(false);
  const alumni = peopleData.filter(p => p.batch !== "Faculty");

  if (!homecoming || editing) {
    return (
      <div className="homecoming-page">
        {header}
        <section className="home-panel homecoming-form-panel">
          <span className="eyebrow">
            {homecoming ? "EDIT EVENT" : "NO HOMECOMING YET"}
          </span>
          <h2>
            {homecoming
              ? "Update the event details."
              : "Set up the school homecoming."}
          </h2>
          <ReunionForm
            initial={homecoming ?? emptyReunion("School Homecoming")}
            submitLabel={homecoming ? "Save changes" : "Create homecoming"}
            onSave={next => {
              setHomecoming(next);
              setEditing(false);
            }}
            onCancel={homecoming ? () => setEditing(false) : undefined}
          />
        </section>
      </div>
    );
  }

  const days = daysUntil(homecoming.date);
  const going = headcount(homecoming);

  return (
    <div className="homecoming-page">
      {header}
      <section className="homecoming-hero-plain">
        <div>
          <span className="eyebrow">SCHOOL HOMECOMING</span>
          <h2>{homecoming.title}</h2>
          {homecoming.description && <p>{homecoming.description}</p>}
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
                <b>{formatDate(homecoming.date, homecoming.time)}</b>
                {homecoming.rsvpDeadline && (
                  <small>RSVP by {formatDate(homecoming.rsvpDeadline)}</small>
                )}
              </div>
            </div>
            <div>
              <span>
                <MapPin size={16} />
              </span>
              <div>
                <small>WHERE</small>
                <b>{homecoming.venue || "Venue to be announced"}</b>
                {homecoming.address && <small>{homecoming.address}</small>}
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
                  {homecoming.capacity ? ` of ${homecoming.capacity}` : ""}{" "}
                  people
                </b>
                <small>
                  {homecoming.ticketPrice
                    ? `${money(homecoming.ticketPrice)} per person`
                    : "Free to attend"}
                </small>
              </div>
            </div>
            {homecoming.dressCode && (
              <div>
                <span>
                  <Shirt size={16} />
                </span>
                <div>
                  <small>DRESS CODE</small>
                  <b>{homecoming.dressCode}</b>
                </div>
              </div>
            )}
          </div>
          {homecoming.contact && (
            <p className="planner-note">Organizer: {homecoming.contact}</p>
          )}
          <div className="planner-actions">
            <button className="button-secondary" onClick={() => setEditing(true)}>
              Edit event details
            </button>
            <button
              className="planner-danger"
              onClick={() =>
                window.confirm(
                  "Delete the homecoming and all its RSVPs? This can’t be undone."
                ) && setHomecoming(null)
              }
            >
              Delete homecoming
            </button>
          </div>
        </section>

        <section className="home-panel rsvp-tracker">
          <span className="eyebrow">RSVP TRACKER</span>
          <RsvpTracker
            alumni={alumni}
            rsvps={homecoming.rsvps}
            capacity={homecoming.capacity}
            rsvpDeadline={homecoming.rsvpDeadline}
            onChange={rsvps => setHomecoming({ ...homecoming, rsvps })}
          />
        </section>
      </div>

      {homecoming.projectNote && (
        <section className="announcement-card">
          <span className="announcement-icon">✳</span>
          <div>
            <span className="eyebrow">SCHOOL PROJECT OR SCHOLARSHIP</span>
            <p>{homecoming.projectNote}</p>
          </div>
          <Check size={18} className="announcement-check" />
        </section>
      )}
    </div>
  );
}
