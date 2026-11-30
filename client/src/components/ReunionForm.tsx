import { ArrowRight } from "lucide-react";
import type { Reunion } from "@/data/reunion";
import "@/pages/reunion.css";

/** Event details form, shared by the Homecoming page and the Reunion planner. */
export function ReunionForm({
  initial,
  submitLabel,
  onSave,
  onCancel,
  hideRsvp = false,
}: {
  initial: Reunion;
  submitLabel: string;
  onSave: (next: Reunion) => void | Promise<unknown>;
  onCancel?: () => void;
  /** Hide the RSVP deadline (used where RSVPs aren't tracked). */
  hideRsvp?: boolean;
}) {
  return (
    <form
      className="reunion-form"
      onSubmit={event => {
        event.preventDefault();
        const f = new FormData(event.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "").trim();
        onSave({
          ...initial,
          title: s("title"),
          date: s("date"),
          time: s("time"),
          venue: s("venue"),
          address: s("address"),
          dressCode: s("dressCode"),
          ticketPrice: Math.max(0, Number(f.get("ticketPrice")) || 0),
          rsvpDeadline: hideRsvp ? initial.rsvpDeadline : s("rsvpDeadline"),
          capacity: Math.max(0, Math.floor(Number(f.get("capacity")) || 0)),
          description: s("description"),
          projectNote: s("projectNote"),
          contact: s("contact"),
        });
      }}
    >
      <label>
        EVENT NAME
        <input
          name="title"
          required
          defaultValue={initial.title}
          placeholder="e.g. 15-Year Homecoming"
        />
      </label>
      <div className="reunion-form-row">
        <label>
          DATE
          <input name="date" type="date" required defaultValue={initial.date} />
        </label>
        <label>
          START TIME
          <input name="time" type="time" defaultValue={initial.time} />
        </label>
        {!hideRsvp && (
          <label>
            RSVP DEADLINE
            <input
              name="rsvpDeadline"
              type="date"
              defaultValue={initial.rsvpDeadline}
            />
          </label>
        )}
      </div>
      <div className="reunion-form-row">
        <label>
          VENUE
          <input
            name="venue"
            defaultValue={initial.venue}
            placeholder="e.g. The school hall"
          />
        </label>
        <label>
          ADDRESS
          <input
            name="address"
            defaultValue={initial.address}
            placeholder="Street, city"
          />
        </label>
      </div>
      <div className="reunion-form-row">
        <label>
          TICKET PRICE PER PERSON (₱)
          <input
            name="ticketPrice"
            type="number"
            min="0"
            step="0.01"
            defaultValue={initial.ticketPrice || ""}
            placeholder="0 if free"
          />
        </label>
        <label>
          CAPACITY
          <input
            name="capacity"
            type="number"
            min="0"
            step="1"
            defaultValue={initial.capacity || ""}
            placeholder="Optional"
          />
        </label>
        <label>
          DRESS CODE
          <input
            name="dressCode"
            defaultValue={initial.dressCode}
            placeholder="e.g. Smart casual"
          />
        </label>
      </div>
      <label>
        ABOUT THE EVENT
        <textarea
          name="description"
          rows={3}
          defaultValue={initial.description}
          placeholder="Program, schedule, what to expect."
        />
      </label>
      <label>
        BATCH PROJECT OR SCHOLARSHIP ANNOUNCEMENT
        <textarea
          name="projectNote"
          rows={2}
          defaultValue={initial.projectNote}
          placeholder="Optional"
        />
      </label>
      <label>
        ORGANIZER CONTACT
        <input
          name="contact"
          defaultValue={initial.contact}
          placeholder="Name and email or phone"
        />
      </label>
      <div className="reunion-form-actions">
        <button type="submit" className="button-primary">
          {submitLabel} <ArrowRight size={15} />
        </button>
        {onCancel && (
          <button type="button" className="button-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
