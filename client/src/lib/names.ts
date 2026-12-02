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

/** Short label that fits inside a round map icon: "Orchid" -> "ORC", "Batch 1998" -> "’98". */
export function abbreviateLabel(label: string, long = false): string {
  const t = label.trim();
  if (!t) return "?";
  const batch = /^batch\s+(\d{4})$/i.exec(t);
  if (batch) return `’${batch[1].slice(2)}`;
  if (/^no section yet$/i.test(t)) return "?";
  const words = t.split(/[\s\-_/]+/).filter(Boolean);
  const meaningful = words.filter(w => !/^(section|sec|class)$/i.test(w));
  const use = meaningful.length ? meaningful : words;
  const cap = long ? 4 : 3;
  if (use.length === 1) return use[0].slice(0, cap).toUpperCase();
  let out = "";
  for (const w of use) {
    out += /^\d+$/.test(w) ? w.slice(0, 2) : w[0];
    if (out.length >= cap) break;
  }
  return out.slice(0, cap).toUpperCase();
}

/** Abbreviations for a set of labels, lengthened or numbered where two would look the same. */
export function abbreviateAll(labels: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  const used = new Set<string>();
  labels.forEach(label => {
    let a = abbreviateLabel(label);
    if (used.has(a)) a = abbreviateLabel(label, true);
    let n = 2;
    const base = a;
    while (used.has(a)) a = `${base.slice(0, 2)}${n++}`;
    used.add(a);
    result[label] = a;
  });
  return result;
}

/** Distinct values, treating "St. Mark" and "St.Mark" as one. Keeps the most common spelling. */
export function distinctByName(values: string[]): string[] {
  const groups = new Map<string, Map<string, number>>();
  values.forEach(raw => {
    const v = raw.trim();
    const key = normalizeName(v);
    if (!v || !key) return;
    const spellings = groups.get(key) ?? new Map<string, number>();
    spellings.set(v, (spellings.get(v) ?? 0) + 1);
    groups.set(key, spellings);
  });
  return Array.from(groups.values())
    .map(sp => Array.from(sp.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0])
    .sort((a, b) => a.localeCompare(b));
}

/** "Batch 1998 · St. Mark", leaving out whatever is missing. */
export const joinMeta = (...parts: Array<string | number | undefined | null>) =>
  parts.map(p => (p === undefined || p === null ? "" : String(p).trim())).filter(Boolean).join(" · ");

/** Same person written two ways: every word of the shorter name appears in the longer one ("Helen Tuaque" / "Helen Tuaque Tuso"). */
export function similarName(a: string, b: string): boolean {
  const x = normalizeName(a).split(" ").filter(Boolean);
  const y = normalizeName(b).split(" ").filter(Boolean);
  if (x.length < 2 || y.length < 2) return sameName(a, b);
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  const set = new Set(long);
  return short.every(t => set.has(t));
}
