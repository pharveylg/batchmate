import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { resizeImage } from "@/lib/image";

/** Wide photo picker for a batch space card (resized before upload). */
export function CoverField({
  value,
  onChange,
}: {
  value: string;
  onChange: (dataUrl: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="cover-field">
      <span>CARD PHOTO (OPTIONAL)</span>
      <div className="cover-preview">
        {value ? <img src={value} alt="Space photo preview" /> : <Camera size={22} />}
      </div>
      <div className="cover-actions">
        <button
          type="button"
          className="button-secondary"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Camera size={15} /> {busy ? "Preparing…" : value ? "Change photo" : "Add photo"}
        </button>
        {value && (
          <button type="button" className="button-secondary" onClick={() => onChange("")}>
            <X size={14} /> Remove
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (!file.type.startsWith("image/")) {
            toast.error("Please choose an image file.");
            return;
          }
          setBusy(true);
          try {
            onChange(await resizeImage(file, 1000));
          } catch {
            toast.error("That image couldn’t be read.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

/** Small "change photo" button shown on a space page for organizers/admins. */
export function CoverChange({
  onPick,
  hasPhoto,
}: {
  onPick: (dataUrl: string) => void | Promise<unknown>;
  hasPhoto: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        type="button"
        className="button-light batch-cover-change"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Camera size={14} /> {busy ? "Saving…" : hasPhoto ? "Change photo" : "Add photo"}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (!file.type.startsWith("image/")) {
            toast.error("Please choose an image file.");
            return;
          }
          setBusy(true);
          try {
            await onPick(await resizeImage(file, 1000));
          } catch {
            toast.error("That image couldn’t be used.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
