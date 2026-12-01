import { useId, useMemo, useState } from "react";
import type { Person } from "@/data/types";
import { sameName } from "@/lib/names";

/**
 * Adviser / teacher field. Suggests faculty already in the community so the same
 * person isn't added twice; a name that isn't found is added to Faculty & staff
 * automatically when the profile is saved.
 */
export function FacultyPicker({
  value,
  onChange,
  faculty,
  name = "mentor",
  placeholder = "Search or type a teacher or adviser",
}: {
  value: string;
  onChange: (v: string) => void;
  faculty: Person[];
  name?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const q = value.trim().toLowerCase();
  const matches = useMemo(
    () =>
      q
        ? faculty
            .filter(p => `${p.name} ${p.nickname} ${p.department ?? ""}`.toLowerCase().includes(q))
            .slice(0, 6)
        : faculty.slice(0, 6),
    [q, faculty]
  );
  const exact = faculty.find(p => sameName(p.name, value));

  return (
    <div className="name-combobox">
      <input
        name={name}
        value={value}
        maxLength={120}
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
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={e => e.key === "Escape" && setOpen(false)}
      />
      {open && matches.length > 0 && (
        <ul className="name-combobox-list" id={listId} role="listbox">
          {matches.map(p => (
            <li
              key={p.id}
              role="option"
              aria-selected={sameName(p.name, value)}
              onMouseDown={e => {
                e.preventDefault();
                onChange(p.name);
                setOpen(false);
              }}
            >
              <img src={p.image} alt="" />
              <span>
                <b>{p.name}</b>
                <small>Faculty &amp; staff{p.department ? ` · ${p.department}` : ""}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
      <small className="faculty-picker-hint">
        {value.trim() && !exact
          ? "Not in the list? They’ll be added to Faculty & staff automatically."
          : "Optional. Pick from Faculty & staff, or type a new name."}
      </small>
    </div>
  );
}
