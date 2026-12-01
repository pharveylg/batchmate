/** Lowercase, no accents or punctuation, single spaces. Used to spot the same person typed two ways. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(mr|mrs|ms|miss|sir|ma'am|dr|prof|engr|atty|fr|sr|bro)\b\.?/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const sameName = (a: string, b: string) => {
  const x = normalizeName(a);
  return x !== "" && x === normalizeName(b);
};
