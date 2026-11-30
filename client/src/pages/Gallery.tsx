import { useMemo, useState, type ReactNode } from "react";
import { Globe2, ImageIcon, LockKeyhole, Plus, Trash2 } from "lucide-react";
import { MemoryUpload } from "@/components/MemoryUpload";
import { hasUploadedPhoto, publicMemories, type Memory } from "@/data/gallery";
import type { Person } from "@/data/types";
import "./gallery.css";

export function MemoryCard({
  memory,
  badge,
  actions,
}: {
  memory: Memory;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <article className="memory-card">
      <img src={memory.image} alt={memory.title || memory.note.slice(0, 80)} />
      <div className="memory-card-body">
        {(memory.title || memory.year) && (
          <h4>
            {memory.title}
            {memory.title && memory.year ? " · " : ""}
            {memory.year}
          </h4>
        )}
        <p>{memory.note}</p>
        <div className="memory-card-foot">
          {badge}
          {actions}
        </div>
      </div>
    </article>
  );
}

export default function GalleryPage({
  header,
  peopleData,
  memories,
  setMemories,
  setProfile,
}: {
  header: ReactNode;
  peopleData: Person[];
  memories: Memory[];
  setMemories: (updater: (current: Memory[]) => Memory[]) => void;
  setProfile: (person: Person) => void;
}) {
  const [tab, setTab] = useState<"Yearbook" | "Memories">("Yearbook");
  const [adding, setAdding] = useState(false);

  const groups = useMemo(() => {
    const withPhotos = peopleData.filter(p => hasUploadedPhoto(p.image));
    const byBatch = new Map<string, Person[]>();
    withPhotos.forEach(p =>
      byBatch.set(p.batch, [...(byBatch.get(p.batch) ?? []), p])
    );
    return Array.from(byBatch.entries()).sort(([a, pa], [b, pb]) => {
      if (a === "Faculty") return 1;
      if (b === "Faculty") return -1;
      return pb[0].year - pa[0].year;
    });
  }, [peopleData]);

  const shown = publicMemories(memories);

  return (
    <div>
      {header}
      <div className="gallery-tabs" role="tablist">
        {(["Yearbook", "Memories"] as const).map(t => (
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

      {tab === "Yearbook" && (
        <>
          <p className="gallery-intro">
            Profile photos of alumni and faculty, grouped by batch. Add a photo
            to a profile from the directory and it appears here.
          </p>
          {!groups.length ? (
            <div className="empty-state">
              <div className="empty-icon">
                <ImageIcon size={24} />
              </div>
              <h3>No profile photos yet.</h3>
              <p>Upload a photo when adding a classmate to start the yearbook.</p>
            </div>
          ) : (
            groups.map(([batch, people]) => (
              <section className="yearbook-group" key={batch}>
                <h3>
                  {batch} <small>{people.length}</small>
                </h3>
                <div className="yearbook-grid">
                  {people.map(p => (
                    <button
                      key={p.id}
                      className="yearbook-card"
                      onClick={() => setProfile(p)}
                    >
                      <img src={p.image} alt={p.name} />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      )}

      {tab === "Memories" && (
        <>
          <div className="gallery-toolbar">
            <p className="gallery-intro">
              Throwback photos and moments. Every photo needs a note. Photos
              shared publicly from batch space galleries appear here too.
            </p>
            {!adding && (
              <button className="button-primary" onClick={() => setAdding(true)}>
                <Plus size={16} /> Share a memory
              </button>
            )}
          </div>
          {adding && (
            <MemoryUpload
              onAdd={memory => {
                setMemories(current => [memory, ...current]);
                setAdding(false);
              }}
              onCancel={() => setAdding(false)}
            />
          )}
          {!shown.length ? (
            <div className="empty-state">
              <div className="empty-icon">
                <ImageIcon size={24} />
              </div>
              <h3>No memories yet.</h3>
              <p>Share the first photo, with a note about it.</p>
            </div>
          ) : (
            <div className="memory-grid">
              {shown.map(m => (
                <MemoryCard
                  key={m.id}
                  memory={m}
                  badge={
                    m.spaceName ? (
                      <span className="memory-badge">
                        <Globe2 size={12} /> From {m.spaceName}
                      </span>
                    ) : (
                      <span className="memory-badge muted">
                        <LockKeyhole size={0} /> Community
                      </span>
                    )
                  }
                  actions={
                    !m.spaceName && (
                      <button
                        className="icon-only"
                        aria-label="Delete memory"
                        onClick={() =>
                          window.confirm("Delete this memory?") &&
                          setMemories(c => c.filter(x => x.id !== m.id))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    )
                  }
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
