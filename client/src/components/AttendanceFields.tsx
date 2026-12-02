import { useId } from "react";
import type { Attendance } from "@/lib/attendance";

/**
 * "How are you connected to this school?" Graduates and people who studied here for a while
 * (often finishing somewhere else) are both part of their class.
 */
export function AttendanceFields({
  value,
  onChange,
  subject = "you",
}: {
  value: Attendance;
  onChange: (next: Attendance) => void;
  /** "you" for your own profile, "they" when adding someone else. */
  subject?: "you" | "they";
}) {
  const id = useId();
  const you = subject === "you";
  const set = (patch: Partial<Attendance>) => onChange({ ...value, ...patch });
  return (
    <fieldset className="attendance-fields">
      <legend>{you ? "HOW ARE YOU CONNECTED TO THIS SCHOOL?" : "HOW IS THIS PERSON CONNECTED TO THE SCHOOL?"}</legend>
      <label className="attendance-option">
        <input
          type="radio"
          name={`${id}-attendance`}
          checked={value.attendance === "graduated"}
          onChange={() => set({ attendance: "graduated" })}
        />
        <span>{you ? "I graduated here" : "Graduated here"}</span>
      </label>
      <label className="attendance-option">
        <input
          type="radio"
          name={`${id}-attendance`}
          checked={value.attendance === "studied"}
          onChange={() => set({ attendance: "studied" })}
        />
        <span>
          {you ? "I studied here for a while" : "Studied here for a while"}
          <small>
            {you ? "You may have finished at another school. " : "They may have finished at another school. "}
            {you ? "You’re still part of this class." : "They’re still part of this class."}
          </small>
        </span>
      </label>
      {value.attendance === "studied" && (
        <div className="attendance-extra">
          <p className="auth-hint">
            Choose the batch year of the class {you ? "you were" : "they were"} with. Not sure? Use the year that class graduated.
          </p>
          <label>
            YEARS AT THIS SCHOOL (OPTIONAL)
            <input
              value={value.yearsAtSchool}
              maxLength={40}
              placeholder="e.g. 1994–1996"
              onChange={e => set({ yearsAtSchool: e.target.value })}
            />
          </label>
          <label>
            WHERE {you ? "YOU" : "THEY"} WENT NEXT (OPTIONAL)
            <input
              value={value.wentOnTo}
              maxLength={120}
              placeholder="e.g. Finished at Xavier, Cagayan de Oro"
              onChange={e => set({ wentOnTo: e.target.value })}
            />
          </label>
          <label className="attendance-hide">
            <input type="checkbox" checked={value.hidden} onChange={e => set({ hidden: e.target.checked })} />
            <span>Don’t show this note on {you ? "my" : "their"} profile</span>
          </label>
        </div>
      )}
    </fieldset>
  );
}
