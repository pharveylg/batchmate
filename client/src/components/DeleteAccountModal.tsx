import { useState } from "react";
import { X } from "lucide-react";

export function DeleteAccountModal({
  onDelete,
  onClose,
}: {
  /** Returns an error message, or null when the account was deleted. */
  onDelete: () => Promise<string | null>;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={e => e.target === e.currentTarget && !busy && onClose()}
    >
      <section
        className="create-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-heading"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close" disabled={busy}>
          <X size={18} />
        </button>
        <span className="eyebrow">THIS CAN’T BE UNDONE</span>
        <h2 id="delete-account-heading">Delete my account.</h2>
        <p>This permanently removes:</p>
        <ul className="delete-list">
          <li>your sign-in account and your place in every community</li>
          <li>the directory profile you claimed, including its photo and contact details</li>
          <li>the memory photos you uploaded</li>
          <li>your feedback notes and any requests still waiting</li>
        </ul>
        <p>
          Profiles you added for other classmates stay, but no longer show you as the
          person who added them.
        </p>
        <form
          onSubmit={async e => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const message = await onDelete();
            setBusy(false);
            if (message) setError(message);
          }}
        >
          <label>
            TYPE DELETE TO CONFIRM
            <input
              value={typed}
              onChange={e => setTyped(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </label>
          {error && <p className="auth-error">{error}</p>}
          <div className="planner-actions">
            <button
              type="submit"
              className="planner-danger"
              disabled={busy || typed.trim() !== "DELETE"}
            >
              {busy ? "Deleting…" : "Delete my account"}
            </button>
            <button type="button" className="button-secondary" onClick={onClose} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
