import { useId, useMemo, useState } from "react";
import type { Person } from "@/data/types";

/**
 * Searchable name field. Suggests people who already exist so a new profile
 * isn't created for someone who is already in the directory.
 */
export function NameCombobox({
  value,
  onChange,
  candidates,
  onPickExisting,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  candidates: Person[];
  onPickExisting: (person: Person) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    return candidates
      .filter(p =>
        `${p.name} ${p.nickname}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [value, candidates]);
  const show = open && value.trim().length > 0;

  return (
    <div className="name-combobox">
      <input
        required
        name="fullName"
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        placeholder={placeholder}
        onChange={event => {
          onChange(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={event => {
          if (!show || !matches.length) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive(i => (i + 1) % matches.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive(i => (i - 1 + matches.length) % matches.length);
          } else if (event.key === "Enter" && matches[active]) {
            event.preventDefault();
            onPickExisting(matches[active]);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {show && (
        <ul className="name-combobox-list" id={listId} role="listbox">
          {matches.map((person, i) => (
            <li
              key={person.id}
              role="option"
              aria-selected={i === active}
              className={i === active ? "is-active" : ""}
              onMouseDown={event => {
                event.preventDefault();
                onPickExisting(person);
              }}
            >
              <img src={person.image} alt="" />
              <span>
                <b>{person.name}</b>
                <small>
                  Already in the directory ·{" "}
                  {person.batch === "Faculty"
                    ? person.department || "Faculty"
                    : person.batch}
                </small>
              </span>
            </li>
          ))}
          <li className="name-combobox-new" role="presentation">
            {matches.length
              ? "Not them? Keep typing to add a new person."
              : `No match. “${value.trim()}” will be added as a new person.`}
          </li>
        </ul>
      )}
    </div>
  );
}
