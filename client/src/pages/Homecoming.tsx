import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  Check,
  ImagePlus,
  MapPin,
  Megaphone,
  Pin,
  Plus,
  Shirt,
  Ticket,
  Trash2,
} from "lucide-react";
import { ReunionForm } from "@/components/ReunionForm";
import { resizeImage } from "@/lib/image";
import { removePoster, uploadPoster, useSignedUrls } from "@/lib/receipts";
import {
  POST_KINDS,
  type Post,
  type PostKind,
  type Reunion,
  daysUntil,
  emptyReunion,
  formatDate,
  money,
  newId,
} from "@/data/reunion";
import "./reunion.css";

/** School-sponsored homecoming: one school-wide event with public posts. */
export default function Homecoming({
  header,
  homecoming,
  setHomecoming,
  communityId,
  canEdit = false,
}: {
  header: ReactNode;
  homecoming: Reunion | null;
  setHomecoming: (next: Reunion | null) => void | Promise<unknown>;
  communityId?: string;
  /** Owners and admins can upload or replace the poster. */
  canEdit?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const posterInput = useRef<HTMLInputElement>(null);
  const posterUrls = useSignedUrls(homecoming?.poster ? [homecoming.poster] : [], "batchmate-posters");
  const posterUrl = homecoming?.poster ? posterUrls[homecoming.poster] : undefined;

  const uploadPosterFile = async (list: FileList | null) => {
    const file = list?.[0];
    if (posterInput.current) posterInput.current.value = "";
    if (!file || !homecoming || !communityId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image (JPG, PNG or a screenshot).");
      return;
    }
    setPosterBusy(true);
    try {
      const path = await uploadPoster(communityId, await resizeImage(file, 1800, 0.9));
      const old = homecoming.poster;
      await setHomecoming({ ...homecoming, poster: path });
      if (old) void removePoster(old);
      toast.success("Poster uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setPosterBusy(false);
    }
  };

  if (!homecoming && !canEdit) {
    return (
      <div className="homecoming-page">
        {header}
        <section className="home-panel homecoming-form-panel">
          <span className="eyebrow">NO HOMECOMING YET</span>
          <h2>The homecoming hasn’t been announced.</h2>
          <p className="planner-empty">
            When the school owner or an admin sets it up, the date, place and posts will appear here.
          </p>
        </section>
      </div>
    );
  }

  if (!homecoming || editing) {
    return (
      <div className="homecoming-page">
        {header}
        <section className="home-panel homecoming-form-panel">
          <span className="eyebrow">
            {homecoming ? "EDIT EVENT" : "NO HOMECOMING YET"}
          </span>
          <h2>
            {homecoming
              ? "Update the event details."
              : "Set up the school homecoming."}
          </h2>
          <ReunionForm
            hideRsvp
            initial={homecoming ?? emptyReunion("School Homecoming")}
            submitLabel={homecoming ? "Save changes" : "Create homecoming"}
            onSave={async next => {
              await setHomecoming(next);
              setEditing(false);
            }}
            onCancel={homecoming ? () => setEditing(false) : undefined}
          />
        </section>
      </div>
    );
  }

  const days = daysUntil(homecoming.date);
  const posts = homecoming.posts ?? [];
  const setPosts = (next: Post[]) =>
    setHomecoming({ ...homecoming, posts: next });

  return (
    <div className="homecoming-page">
      {header}
      <section className="homecoming-hero-plain">
        <div>
          <span className="eyebrow">SCHOOL HOMECOMING</span>
          <h2>{homecoming.title}</h2>
          {homecoming.description && <p>{homecoming.description}</p>}
        </div>
        <div className="countdown-card">
          <small>
            {days === null
              ? "DATE NOT SET"
              : days > 0
                ? "DAYS TO GO"
                : days === 0
                  ? "TODAY"
                  : "EVENT DATE PASSED"}
          </small>
          <b>{days !== null && days > 0 ? days : days === 0 ? "🎉" : "—"}</b>
        </div>
      </section>

      {(homecoming.poster || canEdit) && (
        <section className="home-panel homecoming-poster">
          <span className="eyebrow">EVENT POSTER</span>
          {homecoming.poster ? (
            <button className="poster-frame" onClick={() => setPosterOpen(true)} aria-label="View the poster full size">
              {posterUrl ? <img src={posterUrl} alt={`Poster for ${homecoming.title}`} /> : <span className="skeleton" />}
            </button>
          ) : (
            <p className="planner-empty">
              No poster yet. Upload the flyer so everyone can see it here.
            </p>
          )}
          {canEdit && (
            <div className="planner-actions">
              <input
                ref={posterInput}
                type="file"
                accept="image/*"
                hidden
                onChange={e => void uploadPosterFile(e.target.files)}
              />
              <button className="button-secondary" disabled={posterBusy} onClick={() => posterInput.current?.click()}>
                <ImagePlus size={15} /> {posterBusy ? "Uploading…" : homecoming.poster ? "Replace poster" : "Upload poster"}
              </button>
              {homecoming.poster && (
                <button
                  className="planner-danger"
                  disabled={posterBusy}
                  onClick={async () => {
                    if (!window.confirm("Remove the poster?")) return;
                    const old = homecoming.poster!;
                    await setHomecoming({ ...homecoming, poster: undefined });
                    void removePoster(old);
                  }}
                >
                  Remove poster
                </button>
              )}
            </div>
          )}
        </section>
      )}
      {posterOpen && posterUrl && (
        <div className="finance-lightbox" role="dialog" aria-label="Poster" onClick={() => setPosterOpen(false)}>
          <img src={posterUrl} alt={`Poster for ${homecoming.title}`} onClick={e => e.stopPropagation()} />
        </div>
      )}

      <section className="home-panel event-info homecoming-facts">
        <span className="eyebrow">THE EVENT, AT A GLANCE</span>
        <div className="event-detail-list">
          <div>
            <span>
              <CalendarDays size={16} />
            </span>
            <div>
              <small>WHEN</small>
              <b>{formatDate(homecoming.date, homecoming.time)}</b>
            </div>
          </div>
          <div>
            <span>
              <MapPin size={16} />
            </span>
            <div>
              <small>WHERE</small>
              <b>{homecoming.venue || "Venue to be announced"}</b>
              {homecoming.address && <small>{homecoming.address}</small>}
            </div>
          </div>
          <div>
            <span>
              <Ticket size={16} />
            </span>
            <div>
              <small>ADMISSION</small>
              <b>
                {homecoming.ticketPrice
                  ? `${money(homecoming.ticketPrice)} per person`
                  : "Free to attend"}
              </b>
              {homecoming.capacity > 0 && (
                <small>Capacity {homecoming.capacity}</small>
              )}
            </div>
          </div>
          {homecoming.dressCode && (
            <div>
              <span>
                <Shirt size={16} />
              </span>
              <div>
                <small>DRESS CODE</small>
                <b>{homecoming.dressCode}</b>
              </div>
            </div>
          )}
        </div>
        {homecoming.contact && (
          <p className="planner-note">Contact: {homecoming.contact}</p>
        )}
        <div className="planner-actions" hidden={!canEdit}>
          <button className="button-secondary" onClick={() => setEditing(true)}>
            Edit event details
          </button>
          <button
            className="planner-danger"
            onClick={() =>
              window.confirm(
                "Delete the homecoming and all its posts? This can’t be undone."
              ) && setHomecoming(null)
            }
          >
            Delete homecoming
          </button>
        </div>
      </section>

      {homecoming.projectNote && (
        <section className="announcement-card">
          <span className="announcement-icon">✳</span>
          <div>
            <span className="eyebrow">SCHOOL PROJECT OR SCHOLARSHIP</span>
            <p>{homecoming.projectNote}</p>
          </div>
          <Check size={18} className="announcement-check" />
        </section>
      )}

      <Posts posts={posts} onChange={setPosts} canEdit={canEdit} />
    </div>
  );
}

function Posts({
  posts,
  onChange,
  canEdit = false,
}: {
  posts: Post[];
  onChange: (next: Post[]) => void;
  canEdit?: boolean;
}) {
  const sorted = [...posts].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt
  );
  return (
    <section className="home-panel posts-panel">
      <div className="posts-head">
        <div>
          <span className="eyebrow">PUBLIC POSTS</span>
          <h3>Announcements & updates</h3>
        </div>
      </div>
      <form
        className="post-form"
        hidden={!canEdit}
        onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const f = new FormData(form);
          const title = String(f.get("title") ?? "").trim();
          const body = String(f.get("body") ?? "").trim();
          if (!title || !body) return;
          onChange([
            {
              id: newId(),
              kind: String(f.get("kind")) as PostKind,
              title,
              body,
              pinned: f.get("pinned") === "on",
              createdAt: Date.now(),
            },
            ...posts,
          ]);
          form.reset();
        }}
      >
        <div className="post-form-row">
          <select name="kind" defaultValue="Announcement" aria-label="Type">
            {POST_KINDS.map(k => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <input name="title" required placeholder="Post title" />
        </div>
        <textarea
          name="body"
          required
          rows={3}
          placeholder="Share an announcement, schedule change, call for volunteers or sponsors…"
        />
        <div className="post-form-row">
          <label className="post-pin">
            <input type="checkbox" name="pinned" /> Pin to top
          </label>
          <button className="button-primary" type="submit">
            <Plus size={15} /> Publish post
          </button>
        </div>
      </form>
      {!sorted.length ? (
        <p className="planner-empty">
          {canEdit ? "No posts yet. Publish the first announcement for the event." : "No posts yet."}
        </p>
      ) : (
        <ul className="post-list">
          {sorted.map(p => (
            <li key={p.id} className={p.pinned ? "is-pinned" : ""}>
              <div className="post-meta">
                <span className="post-kind">
                  <Megaphone size={12} /> {p.kind}
                </span>
                {p.pinned && (
                  <span className="post-pinned">
                    <Pin size={12} /> Pinned
                  </span>
                )}
                <small>
                  {new Date(p.createdAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </small>
              </div>
              <h4>{p.title}</h4>
              <p>{p.body}</p>
              <div className="post-actions" hidden={!canEdit}>
                <button
                  className="button-secondary"
                  onClick={() =>
                    onChange(
                      posts.map(x =>
                        x.id === p.id ? { ...x, pinned: !x.pinned } : x
                      )
                    )
                  }
                >
                  {p.pinned ? "Unpin" : "Pin"}
                </button>
                <button
                  className="icon-only"
                  aria-label="Delete post"
                  onClick={() =>
                    window.confirm("Delete this post?") &&
                    onChange(posts.filter(x => x.id !== p.id))
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
