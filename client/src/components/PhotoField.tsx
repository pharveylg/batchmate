import { useRef } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";

const SIZE = 256;

/** Center-crops to a square and downsizes so it fits comfortably in browser storage. */
function toAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas unavailable"));
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        SIZE,
        SIZE
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}

export function PhotoField({
  value,
  fallback,
  onChange,
}: {
  value: string;
  fallback: string;
  onChange: (dataUrl: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="photo-field">
      <img src={value || fallback} alt="" />
      <div>
        <span className="photo-field-label">PHOTO</span>
        <div className="photo-field-actions">
          <button
            type="button"
            className="button-secondary"
            onClick={() => input.current?.click()}
          >
            <Camera size={15} /> {value ? "Change photo" : "Upload photo"}
          </button>
          {value && (
            <button
              type="button"
              className="photo-field-remove"
              onClick={() => onChange("")}
            >
              <X size={14} /> Remove
            </button>
          )}
        </div>
        <small>Optional · JPG or PNG. Saved in this browser only.</small>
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
          try {
            onChange(await toAvatarDataUrl(file));
          } catch {
            toast.error("That image couldn’t be read.");
          }
        }}
      />
    </div>
  );
}
