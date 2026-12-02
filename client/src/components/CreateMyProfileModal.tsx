import { useMemo, useState } from "react";
import { ArrowRight, UsersRound, X } from "lucide-react";
import { NameCombobox } from "@/components/NameCombobox";
import { PhotoField } from "@/components/PhotoField";
import { FacultyPicker } from "@/components/FacultyPicker";
import { SectionPicker } from "@/components/SectionPicker";
import { FieldError } from "@/components/UiStates";
import { AttendanceFields } from "@/components/AttendanceFields";
import { emptyAttendance, type Attendance } from "@/lib/attendance";
import { avatarFor, type Person, type Space } from "@/data/types";

export type MyProfileInput = {
  name: string;
  year: number;
  section: string;
  city: string;
  mentor: string;
  photo?: string;
  joinSpaceIds: string[];
  attendance: Attendance;
};

type Membership = { role: string; status: string } | undefined;

/** One step: make my own profile, and join the spaces for my batch. */
export function CreateMyProfileModal({
  defaultName,
  initialYear,
  initialSection,
  initialAttendance,
  faculty,
  peopleData,
  spaces,
  memberships,
  onPickExisting,
  onCreateSpace,
  onSubmit,
  onClose,
}: {
  defaultName: string;
  initialYear?: number;
  initialSection?: string;
  initialAttendance?: Attendance;
  faculty: Person[];
  peopleData: Person[];
  spaces: Space[];
  memberships: Record<string, Membership>;
  onPickExisting: (person: Person) => void;
  onCreateSpace: (year: number) => Promise<boolean>;
  onSubmit: (input: MyProfileInput) => Promise<boolean>;
  onClose: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [yearText, setYearText] = useState(initialYear ? String(initialYear) : "");
  const [photo, setPhoto] = useState("");
  const [mentor, setMentor] = useState("");
  const [att, setAtt] = useState<Attendance>(initialAttendance ?? emptyAttendance());
  const [sectionText, setSectionText] = useState(initialSection ?? "");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<{ name?: string; year?: string }>({});

  const year = Number(yearText);
  const validYear = Number.isInteger(year) && year >= 1900 && year <= 2100;
  const matching = useMemo(
    () => (validYear ? spaces.filter(s => s.year === String(year)) : []),
    [spaces, year, validYear]
  );
  const wants = (id: string) => !skipped[id];

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={e => e.target === e.currentTarget && !busy && onClose()}
    >
      <section
        className="create-modal create-modal--profile"
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-profile-heading"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close" disabled={busy}>
          <X size={18} />
        </button>
        <span className="eyebrow">YOUR PLACE IN THE CIRCLE</span>
        <h2 id="my-profile-heading">Create my profile.</h2>
        <p>
          We’ll check the directory first so you aren’t added twice, then offer the
          spaces for your batch.
        </p>
        <form
          noValidate
          onSubmit={async e => {
            e.preventDefault();
            const next: { name?: string; year?: string } = {};
            if (name.trim().length < 2) next.name = "Please enter your full name.";
            if (!validYear) next.year = "Enter your batch year, like 1998.";
            else if (!matching.length)
              next.year = `There’s no Batch ${year} space yet. Create it below to continue.`;
            setErrors(next);
            if (next.name || next.year) return;
            const f = new FormData(e.currentTarget);
            setBusy(true);
            const ok = await onSubmit({
              name: name.trim(),
              year,
              section: String(f.get("section") ?? "").trim(),
              city: String(f.get("city") ?? "").trim(),
              mentor: mentor.trim(),
              photo: photo || undefined,
              attendance: att,
              joinSpaceIds: matching
                .filter(s => wants(s.id) && !memberships[s.id])
                .map(s => s.id),
            });
            setBusy(false);
            if (ok) onClose();
          }}
        >
          <PhotoField value={photo} fallback={avatarFor(name || "?")} onChange={setPhoto} />
          <label>
            YOUR FULL NAME
            <NameCombobox
              value={name}
              onChange={v => {
                setName(v);
                setErrors(er => ({ ...er, name: undefined }));
              }}
              candidates={peopleData.filter(p => !p.claimedBy)}
              onPickExisting={onPickExisting}
              placeholder="Search or type your name"
            />
            <FieldError id="my-name-error" message={errors.name} />
          </label>
          <AttendanceFields value={att} onChange={setAtt} />
          <div className="create-form-row">
            <label>
              YOUR BATCH YEAR
              <input
                inputMode="numeric"
                value={yearText}
                maxLength={4}
                placeholder="e.g. 1998"
                aria-invalid={Boolean(errors.year)}
                aria-describedby={errors.year ? "my-year-error" : undefined}
                onChange={e => {
                  setYearText(e.target.value.replace(/\D/g, ""));
                  setErrors(er => ({ ...er, year: undefined }));
                }}
              />
              <small className="auth-hint">
                {att.attendance === "studied"
                  ? "The class you were with (the year that batch graduated)."
                  : "The year you graduated."}
              </small>
              <FieldError id="my-year-error" message={errors.year} />
            </label>
            <label>
              SECTION
              <SectionPicker
                value={sectionText}
                onChange={setSectionText}
                people={peopleData}
                year={validYear ? year : undefined}
                placeholder="Search or type (optional)"
              />
            </label>
          </div>
          <label>
            CITY
            <input name="city" maxLength={120} placeholder="Optional" />
          </label>
          <label>
            ADVISER OR FAVORITE TEACHER
            <FacultyPicker value={mentor} onChange={setMentor} faculty={faculty} />
          </label>

          {validYear && (
            <div className="space-offers" aria-live="polite">
              <span className="eyebrow">SPACES FOR BATCH {year}</span>
              <small className="space-offers-note">
                You’re let in right away when the space allows it. Otherwise its admin approves you.
              </small>
              {matching.length ? (
                <ul>
                  {matching.map(s => {
                    const m = memberships[s.id];
                    return (
                      <li key={s.id}>
                        <UsersRound size={16} />
                        <span>
                          <b>{s.name}</b>
                          <small>
                            {s.members} {s.members === 1 ? "member" : "members"}
                          </small>
                        </span>
                        {m ? (
                          <span className="space-offer-status">
                            {m.status === "approved" ? "You’re in" : "Request pending"}
                          </span>
                        ) : (
                          <label className="space-offer-check">
                            <input
                              type="checkbox"
                              checked={wants(s.id)}
                              onChange={e =>
                                setSkipped(k => ({ ...k, [s.id]: !e.target.checked }))
                              }
                            />
                            Join
                          </label>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="space-offer-empty">
                  <p>No Batch {year} space exists yet. You can start it. You’ll be its organizer and approve who joins.</p>
                  <button
                    type="button"
                    className="button-secondary"
                    disabled={creating}
                    onClick={async () => {
                      setCreating(true);
                      await onCreateSpace(year);
                      setCreating(false);
                    }}
                  >
                    {creating ? "Creating…" : `Create Batch ${year} space`}
                  </button>
                </div>
              )}
            </div>
          )}

          <button type="submit" className="button-primary create-submit" disabled={busy}>
            {busy ? "Creating…" : "Create my profile"} <ArrowRight size={15} />
          </button>
        </form>
      </section>
    </div>
  );
}
