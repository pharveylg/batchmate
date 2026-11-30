import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { newId } from "@/data/reunion";
import type { Memory } from "@/data/gallery";
import { resizeImage } from "@/lib/image";
import "@/pages/gallery.css";

/** Upload a photo with a required note. */
export function MemoryUpload({
  spaceName,
  onAdd,
  onCancel,
}: {
  spaceName?: string;
  onAdd: (memory: Memory) => void | Promise<unknown>;
  onCancel?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="memory-upload"
      onSubmit={event => {
        event.preventDefault();
        if (!image) {
          toast.error("Choose a photo first.");
          return;
        }
        const f = new FormData(event.currentTarget);
        const note = String(f.get("note") ?? "").trim();
        if (!note) return;
        onAdd({
          id: newId(),
          image,
          note,
          title: String(f.get("title") ?? "").trim() || undefined,
          year: String(f.get("year") ?? "").trim() || undefined,
          spaceName,
          isPublic: spaceName ? f.get("isPublic") === "on" : true,
          createdAt: Date.now(),
        });
        setImage("");
        event.currentTarget.reset();
      }}
    >
      <div className="memory-upload-photo">
        {image ? (
          <>
            <img src={image} alt="Selected photo preview" />
            <button
              type="button"
              className="memory-upload-clear"
              aria-label="Remove photo"
              onClick={() => setImage("")}
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <button
            type="button"
            className="memory-upload-pick"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            <Camera size={22} />
            <span>{busy ? "Preparing…" : "Choose a photo"}</span>
          </button>
        )}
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
              setImage(await resizeImage(file));
            } catch {
              toast.error("That image couldn’t be read.");
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
      <div className="memory-upload-fields">
        <label>
          NOTE (REQUIRED)
          <textarea
            name="note"
            required
            rows={3}
            placeholder="Who is in this photo, and what’s the story?"
          />
        </label>
        <div className="memory-upload-row">
          <label>
            TITLE
            <input name="title" placeholder="Optional" />
          </label>
          <label>
            YEAR
            <input name="year" placeholder="Optional, e.g. 2008" maxLength={9} />
          </label>
        </div>
        {spaceName && (
          <label className="memory-upload-check">
            <input type="checkbox" name="isPublic" />
            <span>Make public — also show in the main Gallery’s Memories</span>
          </label>
        )}
        <div className="memory-upload-actions">
          <button type="submit" className="button-primary">
            Add photo
          </button>
          {onCancel && (
            <button type="button" className="button-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
