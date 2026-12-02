import { useRef, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, FileText, ImagePlus, Paperclip, Plus, Trash2, X } from "lucide-react";
import { resizeImage } from "@/lib/image";
import { isPdfPath, removeSpaceFile, uploadSpaceFile, uploadSpacePdf, useSignedUrls } from "@/lib/receipts";

const MAX_PDF = 5 * 1024 * 1024;
import { ReunionForm } from "@/components/ReunionForm";
import { RsvpTracker } from "@/components/RsvpTracker";
import type { Person } from "@/data/types";
import {
  type Attachment,
  type Committee,
  type FileKind,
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
  spaceId?: string;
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
  spaceId,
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
  // (returns the save result so forms can keep what was typed if the save fails)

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
            spaceId={spaceId}
            readOnly={readOnly}
            onPatch={update}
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
          readOnly={readOnly}
        />
      )}
      {tab === "Financials" && (
        <Financials reunion={reunion} onChange={update} spaceId={spaceId} readOnly={readOnly} />
      )}
      {tab === "Guests" && (
        <div className="planner-body">
          {readOnly && (
            <p className="planner-note">Only organizers can change the guest list.</p>
          )}
          <fieldset disabled={readOnly} className="plain-fieldset">
            <RsvpTracker
              alumni={alumni}
              rsvps={reunion.rsvps}
              capacity={reunion.capacity}
              rsvpDeadline={reunion.rsvpDeadline}
              onChange={rsvps => update({ rsvps })}
            />
          </fieldset>
        </div>
      )}
    </section>
  );
}

/** The reunion's poster. Stored privately in the space's folder: members see it, organizers manage it. */
function PosterSection({
  spaceId,
  poster,
  title,
  readOnly,
  onChange,
}: {
  spaceId?: string;
  poster?: string;
  title: string;
  readOnly: boolean;
  onChange: (path: string | undefined) => void;
}) {
  const urls = useSignedUrls(poster ? [poster] : []);
  const url = poster ? urls[poster] : undefined;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  if (!poster && (readOnly || !spaceId)) return null;

  const upload = async (list: FileList | null) => {
    const file = list?.[0];
    if (input.current) input.current.value = "";
    if (!file || !spaceId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image (JPG, PNG or a screenshot).");
      return;
    }
    setBusy(true);
    try {
      const path = await uploadSpaceFile(spaceId, await resizeImage(file, 1800, 0.9));
      const old = poster;
      onChange(path);
      if (old) void removeSpaceFile(old);
      toast.success("Poster uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="plan-poster">
      <span className="eyebrow">EVENT POSTER</span>
      {poster ? (
        <button className="poster-frame" onClick={() => setOpen(true)} aria-label="View the poster full size">
          {url ? <img src={url} alt={`Poster for ${title}`} /> : <span className="skeleton" />}
        </button>
      ) : (
        <p className="planner-empty">No poster yet. Upload the flyer so the batch can see it here.</p>
      )}
      {!readOnly && spaceId && (
        <div className="planner-actions">
          <input ref={input} type="file" accept="image/*" hidden onChange={e => void upload(e.target.files)} />
          <button className="button-secondary" disabled={busy} onClick={() => input.current?.click()}>
            <ImagePlus size={15} /> {busy ? "Uploading…" : poster ? "Replace poster" : "Upload poster"}
          </button>
          {poster && (
            <button
              className="planner-danger"
              disabled={busy}
              onClick={() => {
                if (!window.confirm("Remove the poster?")) return;
                onChange(undefined);
                void removeSpaceFile(poster);
              }}
            >
              Remove poster
            </button>
          )}
        </div>
      )}
      {open && url && (
        <div className="finance-lightbox" role="dialog" aria-label="Poster" onClick={() => setOpen(false)}>
          <img src={url} alt={`Poster for ${title}`} onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

function Overview({
  reunion,
  spaceId,
  readOnly,
  onPatch,
  onEdit,
  onDelete,
}: {
  reunion: Reunion;
  spaceId?: string;
  readOnly: boolean;
  onPatch: (patch: Partial<Reunion>) => void;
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
      <PosterSection
        spaceId={spaceId}
        poster={reunion.poster}
        title={reunion.title}
        readOnly={readOnly}
        onChange={path => onPatch({ poster: path })}
      />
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
      <div className="planner-actions" hidden={readOnly}>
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
  readOnly = false,
}: {
  committees: Committee[];
  onChange: (next: Committee[]) => void;
  readOnly?: boolean;
}) {
  const patch = (id: string, change: Partial<Committee>) =>
    onChange(committees.map(c => (c.id === id ? { ...c, ...change } : c)));
  return (
    <div className="planner-body">
      <form
        className="planner-inline-form"
        hidden={readOnly}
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
          {readOnly
            ? "No committees have been set up yet."
            : "No committees yet. Typical ones: Program, Venue & Food, Finance, Invitations & Outreach, Souvenirs."}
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
                hidden={readOnly}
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
                      disabled={readOnly}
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
                    hidden={readOnly}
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
              hidden={readOnly}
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

/** QR codes, receipts and other images kept with the books. Stored privately; only this space's members can see them. */
function FinanceFiles({
  spaceId,
  files,
  readOnly,
  onChange,
}: {
  spaceId?: string;
  files: Attachment[];
  readOnly: boolean;
  onChange: (next: Attachment[]) => void;
}) {
  const urls = useSignedUrls(files.map(x => x.path));
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<FileKind>("qr");
  const [caption, setCaption] = useState("");
  const [open, setOpen] = useState<Attachment | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const loose = files.filter(x => !x.txnId);

  const add = async (list: FileList | null) => {
    const file = list?.[0];
    if (!file || !spaceId) return;
    const isPdf = file.type === "application/pdf";
    if (!isPdf && !file.type.startsWith("image/")) {
      toast.error("Please choose an image (photo or screenshot) or a PDF.");
      return;
    }
    if (isPdf && file.size > MAX_PDF) {
      toast.error("That PDF is over 5 MB. Please choose a smaller file.");
      return;
    }
    setBusy(true);
    try {
      const path = isPdf
        ? await uploadSpacePdf(spaceId, file)
        : await uploadSpaceFile(spaceId, await resizeImage(file, 1400, 0.9));
      onChange([
        ...files,
        { id: newId(), kind, path, caption: caption.trim(), addedAt: Date.now() },
      ]);
      setCaption("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
      if (pick.current) pick.current.value = "";
    }
  };
  const remove = (a: Attachment) => {
    if (!window.confirm("Remove this image?")) return;
    onChange(files.filter(x => x.id !== a.id));
    void removeSpaceFile(a.path);
  };

  return (
    <div className="finance-files">
      <span className="eyebrow">PAYMENT QR CODES &amp; IMAGES</span>
      {!readOnly && spaceId && (
        <div className="finance-upload">
          <select value={kind} onChange={e => setKind(e.target.value as FileKind)} aria-label="Image type">
            <option value="qr">Payment QR code</option>
            <option value="receipt">Receipt</option>
            <option value="other">Other image</option>
          </select>
          <input
            value={caption}
            onChange={e => setCaption(e.target.value)}
            placeholder="Label (e.g. GCash, Treasurer)"
            maxLength={80}
          />
          <input ref={pick} type="file" accept="image/*,application/pdf" hidden onChange={e => void add(e.target.files)} />
          <button className="button-secondary" disabled={busy} onClick={() => pick.current?.click()}>
            <ImagePlus size={15} /> {busy ? "Uploading…" : "Upload image or PDF"}
          </button>
        </div>
      )}
      {!loose.length ? (
        <p className="planner-empty">
          No files yet. Upload a GCash or bank QR code so batchmates can pay, or keep receipts (images or PDF) here.
        </p>
      ) : (
        <div className="finance-grid">
          {loose.map(a => (
            <figure key={a.id} className={`finance-file ${a.kind}`}>
              {isPdfPath(a.path) ? (
                <a
                  className="finance-thumb finance-pdf"
                  href={urls[a.path]}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open PDF ${a.caption || ""}`}
                >
                  <FileText size={28} />
                  <span>PDF</span>
                </a>
              ) : (
                <button className="finance-thumb" onClick={() => setOpen(a)} aria-label={`View ${a.caption || "image"}`}>
                  {urls[a.path] ? <img src={urls[a.path]} alt={a.caption || a.kind} /> : <span className="skeleton" />}
                </button>
              )}
              <figcaption>
                <b>{a.kind === "qr" ? "QR code" : a.kind === "receipt" ? "Receipt" : "Image"}</b>
                <span>{a.caption || "—"}</span>
              </figcaption>
              {!readOnly && (
                <button className="icon-only finance-remove" aria-label="Remove image" onClick={() => remove(a)}>
                  <Trash2 size={13} />
                </button>
              )}
            </figure>
          ))}
        </div>
      )}
      {open && (
        <div className="finance-lightbox" onClick={() => setOpen(null)} role="dialog" aria-label="Image">
          <button className="icon-only" aria-label="Close" onClick={() => setOpen(null)}>
            <X size={18} />
          </button>
          {urls[open.path] && <img src={urls[open.path]} alt={open.caption || open.kind} onClick={e => e.stopPropagation()} />}
          {open.caption && <p>{open.caption}</p>}
        </div>
      )}
    </div>
  );
}

function Financials({
  reunion,
  onChange,
  spaceId,
  readOnly = false,
}: {
  reunion: Reunion;
  onChange: (patch: Partial<Reunion>) => void | Promise<unknown>;
  spaceId?: string;
  readOnly?: boolean;
}) {
  const { txns } = reunion;
  const [budgetNote, setBudgetNote] = useState("");
  const files = reunion.files ?? [];
  const receiptUrls = useSignedUrls(files.filter(x => x.txnId).map(x => x.path));
  const receiptPick = useRef<HTMLInputElement>(null);
  const [receiptFor, setReceiptFor] = useState<string | null>(null);
  const [receiptBusy, setReceiptBusy] = useState<string | null>(null);
  const attachReceipt = async (list: FileList | null) => {
    const file = list?.[0];
    const txnId = receiptFor;
    if (receiptPick.current) receiptPick.current.value = "";
    if (!file || !txnId || !spaceId) return;
    const isPdf = file.type === "application/pdf";
    if (!isPdf && !file.type.startsWith("image/")) {
      toast.error("Please choose an image (photo or screenshot) or a PDF.");
      return;
    }
    if (isPdf && file.size > MAX_PDF) {
      toast.error("That PDF is over 5 MB. Please choose a smaller file.");
      return;
    }
    setReceiptBusy(txnId);
    try {
      const path = isPdf
        ? await uploadSpacePdf(spaceId, file)
        : await uploadSpaceFile(spaceId, await resizeImage(file, 1400, 0.9));
      onChange({
        files: [...files, { id: newId(), kind: "receipt", path, caption: "", txnId, addedAt: Date.now() }],
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setReceiptBusy(null);
    }
  };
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
      <label className="budget-target" hidden={readOnly}>
        BUDGET TARGET (₱)
        <input
          type="number"
          min="0"
          step="0.01"
          defaultValue={reunion.budgetTarget || ""}
          placeholder="0.00"
          onChange={() => setBudgetNote("")}
          onBlur={async e => {
            const next = Math.max(0, Number(e.target.value) || 0);
            if (next === reunion.budgetTarget) return;
            setBudgetNote("Saving…");
            const ok = await onChange({ budgetTarget: next });
            setBudgetNote(ok === false ? "Not saved. Please try again." : "Saved");
          }}
        />
        <small className="budget-note" role="status" aria-live="polite">
          {budgetNote || "Saves when you leave the field."}
        </small>
      </label>
      <form
        className="planner-inline-form txn-form"
        hidden={readOnly}
        onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const f = new FormData(form);
          const amount = Number(f.get("amount"));
          if (!(amount > 0)) return;
          const ok = await onChange({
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
          // keep what was typed if the save did not go through
          if (ok !== false) form.reset();
        }}
      >
        <label className="txn-field">
          <span>Type</span>
          <select name="kind" defaultValue="expense">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label className="txn-field">
          <span>Category</span>
          <input name="category" placeholder="e.g. Venue" />
        </label>
        <label className="txn-field">
          <span>Description</span>
          <input name="description" placeholder="What is it for?" />
        </label>
        <label className="txn-field">
          <span>Amount (₱)</span>
          <input
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            placeholder="0.00"
            inputMode="decimal"
          />
        </label>
        <label className="txn-field">
          <span>Status</span>
          <select name="status" defaultValue="planned">
            <option value="planned">Planned</option>
            <option value="settled">Paid / received</option>
          </select>
        </label>
        <button className="button-primary" type="submit">
          <Plus size={15} /> Add
        </button>
      </form>
      {!txns.length ? (
        <p className="planner-empty">
          {readOnly
            ? "No entries have been recorded yet."
            : "No entries yet. Record pledges, sponsorships and expenses to track the balance."}
        </p>
      ) : (
        <table className="txn-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Receipt</th>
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
                <td className="receipt-cell">
                  {files
                    .filter(x => x.txnId === t.id)
                    .map(x => (
                      <span key={x.id} className="receipt-chip">
                        {receiptUrls[x.path] ? (
                          <a href={receiptUrls[x.path]} target="_blank" rel="noreferrer" title="Open receipt">
                            {isPdfPath(x.path) ? <FileText size={18} aria-label="PDF receipt" /> : <img src={receiptUrls[x.path]} alt="Receipt" />}
                          </a>
                        ) : (
                          <span className="skeleton" />
                        )}
                        {!readOnly && (
                          <button
                            aria-label="Remove receipt"
                            onClick={() => {
                              if (!window.confirm("Remove this receipt?")) return;
                              onChange({ files: files.filter(f => f.id !== x.id) });
                              void removeSpaceFile(x.path);
                            }}
                          >
                            <X size={10} />
                          </button>
                        )}
                      </span>
                    ))}
                  {!readOnly && spaceId && (
                    <button
                      className="receipt-add"
                      disabled={receiptBusy === t.id}
                      title="Attach a receipt"
                      onClick={() => {
                        setReceiptFor(t.id);
                        receiptPick.current?.click();
                      }}
                    >
                      <Paperclip size={13} /> {receiptBusy === t.id ? "…" : ""}
                    </button>
                  )}
                </td>
                <td>
                  <button
                    className={`status-pill ${t.status}`}
                    disabled={readOnly}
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
                    hidden={readOnly}
                    aria-label="Delete entry"
                    onClick={() => {
                      files.filter(x => x.txnId === t.id).forEach(x => void removeSpaceFile(x.path));
                      onChange({
                        txns: txns.filter(x => x.id !== t.id),
                        files: files.filter(x => x.txnId !== t.id),
                      });
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <input
        ref={receiptPick}
        type="file"
        accept="image/*,application/pdf"
        hidden
        onChange={e => void attachReceipt(e.target.files)}
      />
      <FinanceFiles
        spaceId={spaceId}
        files={files}
        readOnly={readOnly}
        onChange={next => onChange({ files: next })}
      />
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
        Figures are records kept by this space's organizers, saved with the
        reunion plan. This is not a payment system.
        {!readOnly && " For a free event, “expected from tickets” stays at ₱0.00."}
      </p>
    </div>
  );
}
