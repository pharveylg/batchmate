import type { Person } from "@/data/types";

/** How someone is connected to the school: they graduated, or they studied here for a while. */
export type AttendanceKind = "graduated" | "studied";

export type Attendance = {
  attendance: AttendanceKind;
  /** e.g. "1994–1996". Optional. */
  yearsAtSchool: string;
  /** e.g. "Finished at Xavier, Cagayan de Oro". Optional. */
  wentOnTo: string;
  /** The person asked not to show this note to others. */
  hidden: boolean;
};

export const emptyAttendance = (): Attendance => ({
  attendance: "graduated",
  yearsAtSchool: "",
  wentOnTo: "",
  hidden: false,
});

export const attendanceOf = (p: Person): Attendance => ({
  attendance: p.attendance === "studied" ? "studied" : "graduated",
  yearsAtSchool: p.yearsAtSchool ?? "",
  wentOnTo: p.wentOnTo ?? "",
  hidden: Boolean(p.attendanceHidden),
});

/** Whether other people should see that this person studied here (not graduated). */
export const studiedHere = (p: Person) => p.attendance === "studied" && !p.attendanceHidden;

/** "Studied here 1994–1996", or "Studied here". Empty when it should not be shown. */
export function attendanceTag(p: Person, showHidden = false): string {
  if (p.attendance !== "studied") return "";
  if (p.attendanceHidden && !showHidden) return "";
  return p.yearsAtSchool ? `Studied here ${p.yearsAtSchool}` : "Studied here";
}

/** The columns to write for a person row. */
export const attendanceColumns = (a: Attendance) => ({
  attendance: a.attendance,
  years_at_school: a.attendance === "studied" ? a.yearsAtSchool.trim() || null : null,
  went_on_to: a.attendance === "studied" ? a.wentOnTo.trim() || null : null,
  attendance_hidden: a.attendance === "studied" ? a.hidden : false,
});
