import { useState } from "react";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { ReunionForm } from "@/components/ReunionForm";
import { RsvpTracker } from "@/components/RsvpTracker";
import type { Person } from "@/data/types";
import {
  type Committee,
  type Reunion,
  type Txn,
  daysUntil,
  emptyReunion,
  formatDate,
  headcount,
  money,
  newId,
} from "@/data/reunion";
import "@/pages/reunion.css";

type Props = {
  alumni: Person[];
  spaceName: string;
  reunion: Reunion | undefined;
  onChange: (next: Reunion | null) => void | Promise<unknown>;
  /** Members who are not organizers can view but not change the plan. */
  readOnly?: boolean;
};

const TABS = ["Overview", "Committees", "Financials", "Guests"] as const;
type Tab = (typeof TABS)[number];

export function ReunionPlanner({
  alumni,
  spaceName,
  reunion,
  onChange,
  readOnly = false,
}: Props) {
  const [tab, setTab] = useState<Tab>("Overview");
  const [editing, setEditing] = useState(false);

  if (!reunion && readOnly) {
    return (
      <section className="planner">
        <p className="planner-empty">
          No reunion has been planned for {spaceName} yet. An organizer can start one.
        </p>
      </section>
    );
  }

  if (!reunion) {
    return (
      <section className="planner">
        <div className="planner-head">
          <div>
            <span className="eyebrow">REUNION SPACE</span>
            <h3>Plan a reunion for {spaceName}.</h3>
            <p>
              Start with the basics. Committees, budget and the guest list all
              live here once the event exists.
            </p>
          </div>
        </div>
        <ReunionForm
          initial={emptyReunion(`${spaceName} Reunion`)}
          submitLabel="Create reunion"
          onSave={onChange}
        />
      </section>
    );
  }

  const update = (patch: Partial<Reunion>) => onChange({ ...reunion, ...patch });

  return (
    <section className="planner">
      <div className="planner-head">
        <div>
          <span className="eyebrow">REUNION SPACE</span>
          <h3>{reunion.title}</h3>
          <p>
            <CalendarDays size={14} /> {formatDate(reunion.date, reunion.time)}
            {reunion.venue ? ` · ${reunion.venue}` : ""}
          </p>
        </div>
        <div className="planner-tabs" role="tablist">
          {TABS.map(t => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? "selected" : ""}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === "Overview" &&
        (editing ? (
          <ReunionForm
            initial={reunion}
            submitLabel="Save changes"
            onSave={async next => {
              await onChange(next);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <Overview
            reunion={reunion}
            onEdit={() => setEditing(true)}
            onDelete={() => {
              if (
                window.confirm(
                  "Delete this reunion, including committees, financials and RSVPs? This can’t be undone."
                )
              )
                onChange(null);
            }}
          />
        ))}
      {tab === "Committees" && (
        <Committees
          committees={reunion.committees}
          onChange={committees => update({ committees })}
        />
      )}
      {tab === "Financials" && (
        <Financials reunion={reunion} onChange={update} />
      )}
      {tab === "Guests" && (
        <div className="planner-body">
          <RsvpTracker
            alumni={alumni}
            rsvps={reunion.rsvps}
            capacity={reunion.capacity}
            rsvpDeadline={reunion.rsvpDeadline}
            onChange={rsvps => update({ rsvps })}
          />
        </div>
      )}
    </section>
  );
}

function Overview({
  reunion,
  onEdit,
  onDelete,
}: {
  reunion: Reunion;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const days = daysUntil(reunion.date);
  const tasks = reunion.committees.flatMap(c => c.tasks);
  const done = tasks.filter(t => t.done).length;
  const spent = reunion.txns
    .filter(t => t.kind === "expense")
    .reduce((s, t) => s + t.amount, 0);
  return (
    <div className="planner-body">
      <div className="planner-stats">
        <div>
          <b>
            {days === null
              ? "—"
              : days >= 0
                ? days
                : "Past"}
          </b>
          <small>{days !== null && days >= 0 ? "days to go" : "event date"}</small>
        </div>
        <div>
          <b>{headcount(reunion)}</b>
          <small>
            attending{reunion.capacity ? ` of ${reunion.capacity}` : ""}
          </small>
        </div>
        <div>
          <b>{reunion.committees.length}</b>
          <small>committees</small>
        </div>
        <div>
          <b>{tasks.length ? `${done}/${tasks.length}` : "—"}</b>
          <small>tasks done</small>
        </div>
        <div>
          <b>{money(spent)}</b>
          <small>
            spent{reunion.budgetTarget ? ` of ${money(reunion.budgetTarget)}` : ""}
          </small>
        </div>
      </div>
      <dl className="planner-facts">
        <div>
          <dt>Where</dt>
          <dd>
            {[reunion.venue, reunion.address].filter(Boolean).join(" · ") ||
              "Not set"}
          </dd>
        </div>
        <div>
          <dt>Ticket</dt>
          <dd>{reunion.ticketPrice ? money(reunion.ticketPrice) : "Free"}</dd>
        </div>
        <div>
          <dt>RSVP by</dt>
          <dd>{reunion.rsvpDeadline ? formatDate(reunion.rsvpDeadline) : "Not set"}</dd>
        </div>
        <div>
          <dt>Dress code</dt>
          <dd>{reunion.dressCode || "Not set"}</dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{reunion.contact || "Not set"}</dd>
        </div>
      </dl>
      {reunion.description && <p className="planner-note">{reunion.description}</p>}
      <div className="planner-actions">
        <button className="button-secondary" onClick={onEdit}>
          Edit event details
        </button>
        <button className="planner-danger" onClick={onDelete}>
          <Trash2 size={14} /> Delete reunion
        </button>
      </div>
    </div>
  );
}

function Committees({
  committees,
  onChange,
}: {
  committees: Committee[];
  onChange: (next: Committee[]) => void;
}) {
  const patch = (id: string, change: Partial<Committee>) =>
    onChange(committees.map(c => (c.id === id ? { ...c, ...change } : c)));
  return (
    <div className="planner-body">
      <form
        className="planner-inline-form"
        onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const f = new FormData(form);
          const name = String(f.get("name") ?? "").trim();
          if (!name) return;
          onChange([
            ...committees,
            {
              id: newId(),
              name,
              chair: String(f.get("chair") ?? "").trim(),
              members: String(f.get("members") ?? "").trim(),
              tasks: [],
            },
          ]);
          form.reset();
        }}
      >
        <input name="name" required placeholder="Committee (e.g. Venue & Food)" />
        <input name="chair" placeholder="Chair" />
        <input name="members" placeholder="Members (comma separated)" />
        <button className="button-primary" type="submit">
          <Plus size={15} /> Add committee
        </button>
      </form>
      {!committees.length && (
        <p className="planner-empty">
          No committees yet. Typical ones: Program, Venue & Food, Finance,
          Invitations & Outreach, Souvenirs.
        </p>
      )}
      <div className="committee-grid">
        {committees.map(c => (
          <article className="committee-card" key={c.id}>
            <header>
              <div>
                <h4>{c.name}</h4>
                <small>
                  {c.chair ? `Chair: ${c.chair}` : "No chair assigned"}
                </small>
              </div>
              <button
                className="icon-only"
                aria-label={`Delete ${c.name}`}
                onClick={() => onChange(committees.filter(x => x.id !== c.id))}
              >
                <Trash2 size={15} />
              </button>
            </header>
            {c.members && <p className="committee-members">{c.members}</p>}
            <ul className="task-list">
              {c.tasks.map(t => (
                <li key={t.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() =>
                        patch(c.id, {
                          tasks: c.tasks.map(x =>
                            x.id === t.id ? { ...x, done: !x.done } : x
                          ),
                        })
                      }
                    />
                    <span className={t.done ? "is-done" : ""}>{t.text}</span>
                  </label>
                  {t.due && <small>{formatDate(t.due)}</small>}
                  <button
                    className="icon-only"
                    aria-label="Remove task"
                    onClick={() =>
                      patch(c.id, { tasks: c.tasks.filter(x => x.id !== t.id) })
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="task-add"
              onSubmit={event => {
                event.preventDefault();
                const form = event.currentTarget;
                const f = new FormData(form);
                const text = String(f.get("text") ?? "").trim();
                if (!text) return;
                patch(c.id, {
                  tasks: [
                    ...c.tasks,
                    {
                      id: newId(),
                      text,
                      done: false,
                      due: String(f.get("due") ?? "") || undefined,
                    },
                  ],
                });
                form.reset();
              }}
            >
              <input name="text" placeholder="Add a task" />
              <input name="due" type="date" aria-label="Due date" />
              <button className="button-secondary" type="submit">
                Add
              </button>
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}

function Financials({
  reunion,
  onChange,
}: {
  reunion: Reunion;
  onChange: (patch: Partial<Reunion>) => void;
}) {
  const { txns } = reunion;
  const sum = (kind: Txn["kind"], status?: Txn["status"]) =>
    txns
      .filter(t => t.kind === kind && (!status || t.status === status))
      .reduce((s, t) => s + t.amount, 0);
  const expectedTickets = reunion.ticketPrice * headcount(reunion);
  const income = sum("income");
  const expenses = sum("expense");
  const categories = Array.from(
    txns
      .filter(t => t.kind === "expense")
      .reduce((m, t) => m.set(t.category, (m.get(t.category) ?? 0) + t.amount), new Map<string, number>())
  ).sort((a, b) => b[1] - a[1]);
  return (
    <div className="planner-body">
      <div className="planner-stats">
        <div>
          <b>{money(reunion.budgetTarget)}</b>
          <small>budget target</small>
        </div>
        <div>
          <b>{money(income)}</b>
          <small>income recorded</small>
        </div>
        <div>
          <b>{money(expenses)}</b>
          <small>expenses recorded</small>
        </div>
        <div>
          <b className={income - expenses < 0 ? "negative" : ""}>
            {money(income - expenses)}
          </b>
          <small>balance</small>
        </div>
        <div>
          <b>{money(expectedTickets)}</b>
          <small>expected from tickets</small>
        </div>
      </div>
      <label className="budget-target">
        BUDGET TARGET
        <input
          type="number"
          min="0"
          step="0.01"
          defaultValue={reunion.budgetTarget || ""}
          placeholder="0.00"
          onBlur={e =>
            onChange({ budgetTarget: Math.max(0, Number(e.target.value) || 0) })
          }
        />
      </label>
      <form
        className="planner-inline-form txn-form"
        onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const f = new FormData(form);
          const amount = Number(f.get("amount"));
          if (!(amount > 0)) return;
          onChange({
            txns: [
              ...txns,
              {
                id: newId(),
                kind: f.get("kind") === "income" ? "income" : "expense",
                category: String(f.get("category") ?? "").trim() || "General",
                description: String(f.get("description") ?? "").trim(),
                amount,
                status: f.get("status") === "settled" ? "settled" : "planned",
              },
            ],
          });
          form.reset();
        }}
      >
        <select name="kind" defaultValue="expense" aria-label="Type">
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input name="category" placeholder="Category (e.g. Venue)" />
        <input name="description" placeholder="Description" />
        <input
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          required
          placeholder="Amount"
        />
        <select name="status" defaultValue="planned" aria-label="Status">
          <option value="planned">Planned</option>
          <option value="settled">Paid / received</option>
        </select>
        <button className="button-primary" type="submit">
          <Plus size={15} /> Add
        </button>
      </form>
      {!txns.length ? (
        <p className="planner-empty">
          No entries yet. Record pledges, sponsorships and expenses to track the
          balance.
        </p>
      ) : (
        <table className="txn-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Status</th>
              <th className="num">Amount</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {txns.map(t => (
              <tr key={t.id}>
                <td>{t.category}</td>
                <td>{t.description || "—"}</td>
                <td>
                  <button
                    className={`status-pill ${t.status}`}
                    onClick={() =>
                      onChange({
                        txns: txns.map(x =>
                          x.id === t.id
                            ? { ...x, status: x.status === "planned" ? "settled" : "planned" }
                            : x
                        ),
                      })
                    }
                    title="Toggle status"
                  >
                    {t.status === "settled"
                      ? t.kind === "income"
                        ? "Received"
                        : "Paid"
                      : "Planned"}
                  </button>
                </td>
                <td className={`num ${t.kind}`}>
                  {t.kind === "income" ? "+" : "−"}
                  {money(t.amount)}
                </td>
                <td>
                  <button
                    className="icon-only"
                    aria-label="Delete entry"
                    onClick={() => onChange({ txns: txns.filter(x => x.id !== t.id) })}
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {categories.length > 0 && (
        <div className="category-breakdown">
          <span className="eyebrow">EXPENSES BY CATEGORY</span>
          {categories.map(([name, amount]) => (
            <div key={name}>
              <span>{name}</span>
              <i style={{ width: `${Math.max(4, (amount / expenses) * 100)}%` }} />
              <b>{money(amount)}</b>
            </div>
          ))}
        </div>
      )}
      <p className="planner-note">
        Figures are records you enter here, saved with your reunion plan. This is
        not a payment system.
      </p>
    </div>
  );
}
