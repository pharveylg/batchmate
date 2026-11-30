import { useState } from "react";
import { Globe2, ImageIcon, LockKeyhole, Plus, Trash2 } from "lucide-react";
import { MemoryUpload } from "@/components/MemoryUpload";
import type { Memory } from "@/data/gallery";
import { MemoryCard } from "@/pages/Gallery";
import "@/pages/gallery.css";

/** A batch space's own photo gallery. Public photos also appear in the main Memories tab. */
export function SpaceGallery({
  spaceName,
  memories,
  setMemories,
}: {
  spaceName: string;
  memories: Memory[];
  setMemories: (updater: (current: Memory[]) => Memory[]) => void;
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
            Photos here are private to this space. Make a photo public to share
            it to the main Gallery’s Memories.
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
          onAdd={memory => {
            setMemories(current => [memory, ...current]);
            setAdding(false);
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
          {mine.map(m => (
            <MemoryCard
              key={m.id}
              memory={m}
              badge={
                <span className={`memory-badge ${m.isPublic ? "" : "muted"}`}>
                  {m.isPublic ? <Globe2 size={12} /> : <LockKeyhole size={12} />}{" "}
                  {m.isPublic ? "Public · in Memories" : "Private"}
                </span>
              }
              actions={
                <span className="memory-actions">
                  <button
                    className="button-secondary memory-toggle"
                    onClick={() =>
                      setMemories(c =>
                        c.map(x =>
                          x.id === m.id ? { ...x, isPublic: !x.isPublic } : x
                        )
                      )
                    }
                  >
                    {m.isPublic ? "Make private" : "Make public"}
                  </button>
                  <button
                    className="icon-only"
                    aria-label="Delete photo"
                    onClick={() =>
                      window.confirm("Delete this photo?") &&
                      setMemories(c => c.filter(x => x.id !== m.id))
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </span>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
