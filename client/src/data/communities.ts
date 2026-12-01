export const CATEGORIES = [
  { id: "preschool", label: "Preschool / Kindergarten" },
  { id: "primary", label: "Primary / Elementary" },
  { id: "secondary", label: "Secondary / High school" },
  { id: "tertiary", label: "Tertiary / College & university" },
  { id: "graduate", label: "Graduate / Postgraduate" },
  { id: "technical", label: "Technical-vocational" },
  { id: "other", label: "Other" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const categoryLabel = (id?: string) =>
  CATEGORIES.find(c => c.id === id)?.label ?? "Other";
