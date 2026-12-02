import { useState } from "react";
import { ArrowRight, Trash2, X } from "lucide-react";
import { PhotoField } from "@/components/PhotoField";
import { FacultyPicker } from "@/components/FacultyPicker";
import { SectionPicker } from "@/components/SectionPicker";
import { AttendanceFields } from "@/components/AttendanceFields";
import { attendanceOf, type Attendance } from "@/lib/attendance";
import { avatarFor, type Person } from "@/data/types";

export type ProfileEdits = {
  name: string;
  nickname: string;
  section: string;
  city: string;
  industry: string;
  role: string;
  company: string;
  bio: string;
  mentor: string;
  department: string;
  service: string;
  /** undefined = leave alone, null = clear, number = set. Only organizers and admins can change it. */
  deathYear?: number | null;
  /** undefined = keep, "" = remove, data URL = new photo */
  photo?: string;
  /** Alumni only: graduated, or studied here for a while. */
  attendance?: Attendance;
};

const DEFAULT_ROLES = new Set(["Alumni member", "Faculty & Staff"]);

export function EditProfileModal({
  person,
  facultyList,
  onSave,
  onRemove,
  canSetDeathYear = false,
  people = [],
  onClose,
}: {
  person: Person;
  facultyList: Person[];
  /** Everyone in the community, to suggest the sections already in use. */
  people?: Person[];
  canSetDeathYear?: boolean;
  onSave: (edits: ProfileEdits) => Promise<boolean>;
  /** Present when the viewer may remove this entry. */
  onRemove?: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [removing, setRemoving] = useState(false);
  const faculty = person.batch === "Faculty";
  const hasPhoto = !person.image.startsWith("data:image/svg+xml");
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [mentor, setMentor] = useState(person.mentor ?? "");
  const [att, setAtt] = useState<Attendance>(attendanceOf(person));
  const [sectionText, setSectionText] = useState(person.section === "Unlisted" ? "" : person.section);
  const shown = photo === undefined ? (hasPhoto ? person.image : "") : photo;
  const val = (v: unknown) => String(v ?? "").trim();
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section
        className="create-modal create-modal--profile"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-heading"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <span className="eyebrow">KEEP IT CURRENT</span>
        <h2 id="edit-profile-heading">Edit profile.</h2>
        <form
          onSubmit={async e => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const name = val(f.get("name"));
            if (name.length < 2) return;
            setBusy(true);
            const ok = await onSave({
              name,
              nickname: val(f.get("nickname")),
              section: val(f.get("section")),
              city: val(f.get("city")),
              industry: val(f.get("industry")),
              role: val(f.get("role")),
              company: val(f.get("company")),
              bio: val(f.get("bio")),
              mentor: val(mentor),
              department: val(f.get("department")),
              service: val(f.get("service")),
              deathYear: canSetDeathYear
                ? Number(f.get("deathYear")) > 0
                  ? Number(f.get("deathYear"))
                  : null
                : undefined,
              photo,
              attendance: faculty ? undefined : att,
            });
            setBusy(false);
            if (ok) onClose();
          }}
        >
          <PhotoField
            value={shown}
            fallback={avatarFor(person.name)}
            onChange={v => setPhoto(v)}
          />
          <label>
            FULL NAME
            <input name="name" required maxLength={120} defaultValue={person.name} />
          </label>
          {!faculty && <AttendanceFields value={att} onChange={setAtt} subject={person.claimedBy ? "you" : "they"} />}
          <div className="create-form-row">
            <label>
              NICKNAME
              <input name="nickname" maxLength={60} defaultValue={person.nickname} />
            </label>
            {!faculty && (
              <label>
                SECTION
                <SectionPicker value={sectionText} onChange={setSectionText} people={people} year={person.year} />
              </label>
            )}
          </div>
          <div className="create-form-row">
            <label>
              CITY
              <input name="city" maxLength={120} defaultValue={person.city} />
            </label>
            <label>
              INDUSTRY
              <input
                name="industry"
                maxLength={120}
                defaultValue={person.industry === "Other" ? "" : person.industry}
              />
            </label>
          </div>
          <div className="create-form-row">
            <label>
              ROLE OR JOB TITLE
              <input
                name="role"
                maxLength={120}
                defaultValue={DEFAULT_ROLES.has(person.role) ? "" : person.role}
              />
            </label>
            <label>
              COMPANY
              <input
                name="company"
                maxLength={120}
                defaultValue={person.company === "Community member" ? "" : person.company}
              />
            </label>
          </div>
          {faculty ? (
            <div className="create-form-row">
              <label>
                DEPARTMENT
                <input name="department" maxLength={120} defaultValue={person.department ?? ""} />
              </label>
              <label>
                YEARS OF SERVICE
                <input name="service" maxLength={60} defaultValue={person.service ?? ""} />
              </label>
            </div>
          ) : (
            <label>
              ADVISER OR MENTOR
              <FacultyPicker value={mentor} onChange={setMentor} faculty={facultyList} />
            </label>
          )}
          {canSetDeathYear && (
            <label>
              YEAR OF DEATH
              <input
                type="number"
                name="deathYear"
                min="1900"
                max="2100"
                defaultValue={person.deathYear ?? ""}
                placeholder="Leave empty if living · adds In Memoriam"
              />
            </label>
          )}
          <label>
            BIO
            <textarea name="bio" rows={3} maxLength={1000} defaultValue={person.bio} />
          </label>
          <button type="submit" className="button-primary create-submit" disabled={busy}>
            {busy ? "Saving…" : "Save profile"} <ArrowRight size={15} />
          </button>
        </form>
        {onRemove && (
          <div className="remove-zone">
            <div>
              <b>{faculty ? "Remove from faculty & staff" : "Remove this profile"}</b>
              <small>
                {faculty
                  ? "Takes them off the faculty list and the map. Batchmates who named them as an adviser keep the name."
                  : "Takes this profile off the directory, Yearbook and maps."}
              </small>
            </div>
            <button
              type="button"
              className="button-danger"
              disabled={removing || busy}
              onClick={async () => {
                if (
                  !window.confirm(
                    `Remove ${person.name}? ${faculty ? "They will no longer appear in faculty & staff or on the map." : "They will no longer appear in the directory or on the maps."}`
                  )
                )
                  return;
                setRemoving(true);
                const ok = await onRemove();
                setRemoving(false);
                if (ok) onClose();
              }}
            >
              <Trash2 size={14} /> {removing ? "Removing…" : "Remove"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
