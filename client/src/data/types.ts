export type Person = {
  id: string;
  name: string;
  nickname: string;
  role: string;
  company: string;
  batch: string;
  year: number;
  section: string;
  city: string;
  industry: string;
  image: string;
  initials: string;
  color: string;
  bio: string;
  birthYear?: number;
  emailOrSocial?: string;
  mentor?: string;
  memorial?: boolean;
  deathYear?: number;
  service?: string;
  department?: string;
  spaceId?: string;
  communityId?: string;
  messenger?: string;
  createdBy?: string;
  claimedBy?: string;
  /** "studied" = was part of this class but may have finished elsewhere. Default: graduated. */
  attendance?: "graduated" | "studied";
  yearsAtSchool?: string;
  wentOnTo?: string;
  /** The person asked not to show the "studied here" note to others. */
  attendanceHidden?: boolean;
};

export type Space = {
  id: string;
  slug: string;
  name: string;
  detail: string;
  members: number;
  year: string;
  published: boolean;
  tint: string;
  image: string;
  tag: string;
  communityId?: string;
  autoJoin?: boolean;
};

/** Generates a neutral initials avatar as a data URI (no uploaded photo needed). */
export function avatarFor(name: string): string {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map(part => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#dfe5f3"/><text x="50%" y="54%" font-family="Georgia,serif" font-size="88" fill="#091d50" text-anchor="middle" dominant-baseline="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
