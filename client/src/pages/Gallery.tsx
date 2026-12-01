import { useMemo, useState, type ReactNode } from "react";
import { Check, Flag, Globe2, ImageIcon, Plus, Trash2, X } from "lucide-react";
import { MemoryUpload } from "@/components/MemoryUpload";
import { ListSearch } from "@/components/ListSearch";
import { NoResults } from "@/components/UiStates";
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
  me,
  isAdmin,
  peopleData,
  memories,
  onAdd,
  onDelete,
  onModerate,
  onReport,
  setProfile,
}: {
  header: ReactNode;
  me: string;
  isAdmin: boolean;
  peopleData: Person[];
  memories: Memory[];
  onAdd: (memory: Memory) => Promise<boolean>;
  onDelete: (id: string) => void;
  onModerate: (id: string, status: "approved" | "rejected") => void;
  onReport: (id: string, reason: string) => void;
  setProfile: (person: Person) => void;
}) {
  const [tab, setTab] = useState<"Yearbook" | "Memories">("Yearbook");
  const [adding, setAdding] = useState(false);
  const [yq, setYq] = useState("");

  const groups = useMemo(() => {
    const q = yq.trim().toLowerCase();
    const withPhotos = peopleData.filter(
      p =>
        hasUploadedPhoto(p.image) &&
        (!q || `${p.name} ${p.nickname} ${p.batch} ${p.section}`.toLowerCase().includes(q))
    );
    const byBatch = new Map<string, Person[]>();
    withPhotos.forEach(p =>
      byBatch.set(p.batch, [...(byBatch.get(p.batch) ?? []), p])
    );
    return Array.from(byBatch.entries()).sort(([a, pa], [b, pb]) => {
      if (a === "Faculty") return 1;
      if (b === "Faculty") return -1;
      return pb[0].year - pa[0].year;
    });
  }, [peopleData, yq]);
  const anyPhotos = useMemo(
    () => peopleData.some(p => hasUploadedPhoto(p.image)),
    [peopleData]
  );

  const shown = publicMemories(memories, me);
  const queue = isAdmin
    ? memories.filter(m => (!m.spaceName || m.isPublic) && m.status === "pending")
    : [];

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
            {t === "Memories" && queue.length > 0 ? ` (${queue.length} to review)` : ""}
          </button>
        ))}
      </div>

      {tab === "Yearbook" && (
        <>
          <p className="gallery-intro">
            Profile photos of alumni and faculty, grouped by batch. Add a photo
            to a profile from the directory and it appears here.
          </p>
          {anyPhotos && (
            <ListSearch
              value={yq}
              onChange={setYq}
              placeholder="Search the yearbook by name, batch or section…"
            />
          )}
          {!groups.length && anyPhotos ? (
            <NoResults query={yq} noun="yearbook photos" onClear={() => setYq("")} />
          ) : !groups.length ? (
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
              Throwback photos and moments. Every photo needs a note, and
              appears here once an admin approves it.
            </p>
            {!adding && (
              <button className="button-primary" onClick={() => setAdding(true)}>
                <Plus size={16} /> Share a memory
              </button>
            )}
          </div>
          {adding && (
            <MemoryUpload
              onAdd={async memory => {
                if (await onAdd(memory)) setAdding(false);
              }}
              onCancel={() => setAdding(false)}
            />
          )}
          {queue.length > 0 && (
            <section className="moderation-queue">
              <h4>Waiting for approval ({queue.length})</h4>
              <div className="memory-grid">
                {queue.map(m => (
                  <MemoryCard
                    key={m.id}
                    memory={m}
                    badge={
                      m.spaceName ? (
                        <span className="memory-badge">From {m.spaceName}</span>
                      ) : null
                    }
                    actions={
                      <span className="memory-actions">
                        <button
                          className="button-primary memory-toggle"
                          onClick={() => onModerate(m.id, "approved")}
                        >
                          <Check size={13} /> Approve
                        </button>
                        <button
                          className="button-secondary memory-toggle"
                          onClick={() => onModerate(m.id, "rejected")}
                        >
                          <X size={13} /> Reject
                        </button>
                      </span>
                    }
                  />
                ))}
              </div>
            </section>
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
                    m.status === "pending" ? (
                      <span className="memory-badge muted">Awaiting approval</span>
                    ) : m.spaceName ? (
                      <span className="memory-badge">
                        <Globe2 size={12} /> From {m.spaceName}
                      </span>
                    ) : (
                      <span className="memory-badge muted">Community</span>
                    )
                  }
                  actions={
                    <span className="memory-actions">
                      {m.createdBy !== me && (
                        <button
                          className="icon-only"
                          aria-label="Report this photo"
                          title="Report this photo"
                          onClick={() => {
                            const reason = window.prompt(
                              "Why are you reporting this photo?"
                            );
                            if (reason?.trim()) onReport(m.id, reason.trim());
                          }}
                        >
                          <Flag size={14} />
                        </button>
                      )}
                      {(m.createdBy === me || isAdmin) && (
                        <button
                          className="icon-only"
                          aria-label="Delete memory"
                          onClick={() =>
                            window.confirm("Delete this memory?") && onDelete(m.id)
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </span>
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
