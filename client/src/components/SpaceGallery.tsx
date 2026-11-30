import { useState } from "react";
import { Globe2, ImageIcon, LockKeyhole, Plus, Trash2 } from "lucide-react";
import { MemoryUpload } from "@/components/MemoryUpload";
import type { Memory } from "@/data/gallery";
import { MemoryCard } from "@/pages/Gallery";
import "@/pages/gallery.css";

/** A batch space's own photo gallery. Public photos also appear in the main Memories tab once approved. */
export function SpaceGallery({
  spaceName,
  me,
  canModerate,
  memories,
  onAdd,
  onTogglePublic,
  onModerate,
  onDelete,
}: {
  spaceName: string;
  me: string;
  canModerate: boolean;
  memories: Memory[];
  onAdd: (memory: Memory) => Promise<boolean>;
  onTogglePublic: (id: string, isPublic: boolean) => void;
  onModerate: (id: string, status: "approved" | "rejected") => void;
  onDelete: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const mine = memories
    .filter(m => m.spaceName === spaceName)
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <section className="space-gallery">
      <div className="gallery-toolbar">
        <div>
          <span className="eyebrow">SPACE GALLERY</span>
          <p className="gallery-intro">
            Photos here are private to this space. Make a photo public to submit
            it to the main Gallery’s Memories; an organizer or admin approves it
            first.
          </p>
        </div>
        {!adding && (
          <button className="button-primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add a photo
          </button>
        )}
      </div>
      {adding && (
        <MemoryUpload
          spaceName={spaceName}
          onAdd={async memory => {
            if (await onAdd(memory)) setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      {!mine.length ? (
        <div className="empty-state">
          <div className="empty-icon">
            <ImageIcon size={24} />
          </div>
          <h3>No photos in this space yet.</h3>
          <p>Add a photo with a note to start the gallery.</p>
        </div>
      ) : (
        <div className="memory-grid">
          {mine.map(m => {
            const label = !m.isPublic
              ? "Private"
              : m.status === "approved"
                ? "Public · in Memories"
                : m.status === "rejected"
                  ? "Public request declined"
                  : "Public · awaiting approval";
            return (
              <MemoryCard
                key={m.id}
                memory={m}
                badge={
                  <span className={`memory-badge ${m.isPublic && m.status === "approved" ? "" : "muted"}`}>
                    {m.isPublic ? <Globe2 size={12} /> : <LockKeyhole size={12} />} {label}
                  </span>
                }
                actions={
                  <span className="memory-actions">
                    {canModerate && m.isPublic && m.status === "pending" && (
                      <>
                        <button
                          className="button-primary memory-toggle"
                          onClick={() => onModerate(m.id, "approved")}
                        >
                          Approve
                        </button>
                        <button
                          className="button-secondary memory-toggle"
                          onClick={() => onModerate(m.id, "rejected")}
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {(m.createdBy === me || canModerate) && (
                      <button
                        className="button-secondary memory-toggle"
                        onClick={() => onTogglePublic(m.id, !m.isPublic)}
                      >
                        {m.isPublic ? "Make private" : "Make public"}
                      </button>
                    )}
                    {(m.createdBy === me || canModerate) && (
                      <button
                        className="icon-only"
                        aria-label="Delete photo"
                        onClick={() =>
                          window.confirm("Delete this photo?") && onDelete(m.id)
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </span>
                }
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
