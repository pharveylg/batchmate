export type Task = { id: string; text: string; done: boolean; due?: string };

export type Committee = {
  id: string;
  name: string;
  chair: string;
  members: string;
  tasks: Task[];
};

export type Txn = {
  id: string;
  kind: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  status: "planned" | "settled";
};

/** An uploaded image on the Financials page: a payment QR code, a receipt, or anything else. */
export type FileKind = "qr" | "receipt" | "other";
export type Attachment = {
  id: string;
  kind: FileKind;
  /** Path in the private batchmate-receipts bucket. */
  path: string;
  caption: string;
  /** Receipt attached to this entry. */
  txnId?: string;
  addedAt: number;
};

export type Rsvp = {
  id: string;
  /** Registered alum this RSVP belongs to. */
  personId?: string;
  name: string;
  status: "going" | "maybe" | "declined";
  guests: number;
  note?: string;
};

export const POST_KINDS = [
  "Announcement",
  "Schedule",
  "Registration",
  "Volunteers",
  "Sponsors",
  "Other",
] as const;
export type PostKind = (typeof POST_KINDS)[number];

/** A public post on the school homecoming page. */
export type Post = {
  id: string;
  kind: PostKind;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: number;
};

export type Reunion = {
  /** Public posts (school homecoming only). */
  posts?: Post[];
  /** Event poster, a path in the private batchmate-posters bucket (school homecoming only). */
  poster?: string;
  title: string;
  date: string; // yyyy-mm-dd
  time: string; // hh:mm
  venue: string;
  address: string;
  dressCode: string;
  ticketPrice: number;
  rsvpDeadline: string;
  capacity: number;
  description: string;
  projectNote: string; // scholarship / batch project announcement
  contact: string;
  budgetTarget: number;
  committees: Committee[];
  txns: Txn[];
  files?: Attachment[];
  rsvps: Rsvp[];
};

export const emptyReunion = (title = ""): Reunion => ({
  title,
  date: "",
  time: "",
  venue: "",
  address: "",
  dressCode: "",
  ticketPrice: 0,
  rsvpDeadline: "",
  capacity: 0,
  description: "",
  projectNote: "",
  contact: "",
  budgetTarget: 0,
  committees: [],
  txns: [],
  rsvps: [],
});

export const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const money = (n: number) =>
  n.toLocaleString("en-PH", { style: "currency", currency: "PHP" });

export function daysUntil(date: string): number | null {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00`).getTime();
  if (Number.isNaN(target)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today.getTime()) / 86_400_000);
}

export function formatDate(date: string, time?: string): string {
  if (!date) return "Date to be announced";
  const d = new Date(`${date}T${time || "00:00"}:00`);
  if (Number.isNaN(d.getTime())) return date;
  const day = d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return time
    ? `${day} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
    : day;
}

export const headcount = (r: Reunion) =>
  r.rsvps
    .filter(x => x.status === "going")
    .reduce((sum, x) => sum + 1 + Math.max(0, x.guests), 0);
