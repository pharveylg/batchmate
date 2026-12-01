import { useState } from "react";
import { CheckCheck, Eye, Send } from "lucide-react";
import type { FeedbackItem } from "@/hooks/useBatchmateData";
import { useDraft } from "@/hooks/useDraft";
import { FieldError } from "@/components/UiStates";

const KIND_LABEL: Record<FeedbackItem["kind"], string> = {
  feature: "Feature request",
  bug: "Something is broken",
  note: "Note to admin",
};
const STATUS_LABEL: Record<FeedbackItem["status"], string> = {
  new: "Sent",
  seen: "Seen",
  done: "Done",
};

const when = (t: number) =>
  new Date(t).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export function FeedbackPage({
  items,
  isAdmin,
  onSend,
  onUpdate,
  onBack,
}: {
  onBack?: () => void;
  items: FeedbackItem[];
  isAdmin: boolean;
  onSend: (kind: FeedbackItem["kind"], message: string) => Promise<boolean>;
  onUpdate: (
    id: string,
    status: FeedbackItem["status"],
    reply: string
  ) => void | Promise<unknown>;
}) {
  const [kind, setKind] = useState<FeedbackItem["kind"]>("feature");
  const [message, setMessage, clearDraft] = useDraft("feedback");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const mine = items.filter(i => i.mine);
  const inbox = items.filter(i => !i.mine || isAdmin);

  return (
    <div className="guided-page feedback-page">
      <span className="eyebrow">WE’RE LISTENING</span>
      <h1>Feature request or note to the admin.</h1>
      <p>
        Have an idea, found something broken, or just want to tell the admin
        something? Send it here. Only the admin can read it.
      </p>

      {sent && (
        <div className="state-success" role="status">
          <b>Sent. Thank you!</b>
          <p>The admin has your note. Any reply will show under “Your notes” below.</p>
          <div className="planner-actions">
            <button className="button-secondary" onClick={() => setSent(false)}>
              Send another
            </button>
            {onBack && (
              <button className="button-primary" onClick={onBack}>
                Back to overview
              </button>
            )}
          </div>
        </div>
      )}
      <form
        className="feedback-form"
        hidden={sent}
        noValidate
        onSubmit={async e => {
          e.preventDefault();
          if (message.trim().length < 3) {
            setError("Please write at least a few words so the admin can understand.");
            return;
          }
          setError("");
          setBusy(true);
          const ok = await onSend(kind, message.trim());
          setBusy(false);
          if (ok) {
            clearDraft();
            setSent(true);
          }
        }}
      >
        <div className="feedback-kinds" role="radiogroup" aria-label="Type">
          {(Object.keys(KIND_LABEL) as FeedbackItem["kind"][]).map(k => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              className={kind === k ? "selected" : ""}
              onClick={() => setKind(k)}
            >
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <textarea
          value={message}
          onChange={e => {
            setMessage(e.target.value);
            setError("");
          }}
          rows={5}
          maxLength={2000}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "feedback-error" : undefined}
          placeholder={
            kind === "feature"
              ? "What would make myBatchMate better for you?"
              : kind === "bug"
                ? "What happened, and where? What did you expect?"
                : "Write your note…"
          }
        />
        <FieldError id="feedback-error" message={error} />
        <div className="feedback-form-foot">
          <small>
            {message.length}/2000
            {message ? " · draft saved on this device" : ""}
          </small>
          <button className="button-primary" type="submit" disabled={busy}>
            <Send size={15} /> {busy ? "Sending…" : "Send"}
          </button>
        </div>
      </form>

      {mine.length > 0 && (
        <section className="feedback-list">
          <span className="eyebrow">YOUR NOTES</span>
          <ul>
            {mine.map(i => (
              <li key={i.id}>
                <div className="feedback-meta">
                  <span className="feedback-kind">{KIND_LABEL[i.kind]}</span>
                  <span className={`feedback-status status-${i.status}`}>
                    {STATUS_LABEL[i.status]}
                  </span>
                  <small>{when(i.createdAt)}</small>
                </div>
                <p>{i.message}</p>
                {i.adminReply && (
                  <p className="feedback-reply">
                    <b>Admin:</b> {i.adminReply}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isAdmin && (
        <section className="feedback-list feedback-inbox">
          <span className="eyebrow">
            ADMIN INBOX · {inbox.filter(i => i.status === "new").length} NEW
          </span>
          {!inbox.length && <p className="planner-empty">Nothing yet.</p>}
          <ul>
            {inbox.map(i => (
              <InboxRow key={i.id} item={i} onUpdate={onUpdate} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function InboxRow({
  item,
  onUpdate,
}: {
  item: FeedbackItem;
  onUpdate: (
    id: string,
    status: FeedbackItem["status"],
    reply: string
  ) => void | Promise<unknown>;
}) {
  const [reply, setReply] = useState(item.adminReply ?? "");
  return (
    <li>
      <div className="feedback-meta">
        <span className="feedback-kind">{KIND_LABEL[item.kind]}</span>
        <span className={`feedback-status status-${item.status}`}>
          {STATUS_LABEL[item.status]}
        </span>
        <small>
          {item.authorName}
          {item.communityName ? ` · ${item.communityName}` : ""} ·{" "}
          {when(item.createdAt)}
        </small>
      </div>
      <p>{item.message}</p>
      <input
        value={reply}
        onChange={e => setReply(e.target.value)}
        placeholder="Optional reply to this person"
        maxLength={1000}
      />
      <div className="planner-actions">
        {item.status === "new" && (
          <button
            className="button-secondary"
            onClick={() => onUpdate(item.id, "seen", reply)}
          >
            <Eye size={14} /> Mark seen
          </button>
        )}
        {item.status !== "done" && (
          <button
            className="button-primary"
            onClick={() => onUpdate(item.id, "done", reply)}
          >
            <CheckCheck size={14} /> Mark done
          </button>
        )}
        {reply.trim() !== (item.adminReply ?? "") && (
          <button
            className="button-secondary"
            onClick={() => onUpdate(item.id, item.status, reply)}
          >
            Save reply
          </button>
        )}
      </div>
    </li>
  );
}
