import { useId, useMemo, useState } from "react";
import type { Person } from "@/data/types";
import { normalizeName } from "@/lib/names";

/** Sections already used in this community, most-used first, ones from `year` ahead of the rest. */
export function sectionOptions(people: Person[], year?: number) {
  const counts = new Map<string, { name: string; total: number; inYear: number }>();
  people
    .filter(p => p.batch !== "Faculty")
    .forEach(p => {
      const name = (p.section ?? "").trim();
      if (!name || name === "Unlisted") return;
      const key = normalizeName(name);
      const cur = counts.get(key) ?? { name, total: 0, inYear: 0 };
      cur.total += 1;
      if (year && p.year === year) cur.inYear += 1;
      counts.set(key, cur);
    });
  return Array.from(counts.values()).sort(
    (a, b) => b.inYear - a.inYear || b.total - a.total || a.name.localeCompare(b.name)
  );
}

/**
 * Section / room field. A searchable list of the sections people have already used, so
 * "Rose", "rose" and "Rose " don't become three sections. A new name is still allowed.
 */
export function SectionPicker({
  value,
  onChange,
  people,
  year,
  name = "section",
  placeholder = "Search or type a section",
}: {
  value: string;
  onChange: (v: string) => void;
  people: Person[];
  year?: number;
  name?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const options = useMemo(() => sectionOptions(people, year), [people, year]);
  const q = value.trim().toLowerCase();
  const matches = useMemo(
    () => (q ? options.filter(o => o.name.toLowerCase().includes(q)) : options).slice(0, 8),
    [q, options]
  );
  const same = options.find(o => normalizeName(o.name) === normalizeName(value));

  return (
    <div className="name-combobox">
      <input
        name={name}
        value={value}
        maxLength={80}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && matches.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        placeholder={placeholder}
        onChange={e => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() =>
          setTimeout(() => {
            setOpen(false);
            // same section typed another way: use the spelling already in the list
            if (same && same.name !== value.trim()) onChange(same.name);
          }, 120)
        }
        onKeyDown={e => e.key === "Escape" && setOpen(false)}
      />
      {open && matches.length > 0 && (
        <ul className="name-combobox-list" id={listId} role="listbox">
          {matches.map(o => (
            <li
              key={o.name}
              role="option"
              aria-selected={normalizeName(o.name) === normalizeName(value)}
              onMouseDown={e => {
                e.preventDefault();
                onChange(o.name);
                setOpen(false);
              }}
            >
              <span>
                <b>{o.name}</b>
                <small>
                  {o.total} {o.total === 1 ? "person" : "people"}
                  {year && o.inYear ? ` · ${o.inYear} in Batch ${year}` : ""}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
      <small className="faculty-picker-hint">
        {value.trim() && !same
          ? "New section. It will be added to the list."
          : "Optional. Pick an existing section, or type a new one."}
      </small>
    </div>
  );
}
