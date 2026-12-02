import { useEffect, useState } from "react";
import { ArrowRight, Search, UsersRound } from "lucide-react";
import type { CommunityInfo, PublicCommunity } from "@/hooks/useBatchmateData";
import { CATEGORIES, categoryLabel } from "@/data/communities";

/** Debounced search over published communities. */
export function useCommunitySearch(
  query: string,
  search: (q: string, category?: string) => Promise<PublicCommunity[]>,
  minLength = 0,
  category = ""
) {
  const [results, setResults] = useState<PublicCommunity[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (query.trim().length < minLength) {
      setResults([]);
      return;
    }
    let live = true;
    setLoading(true);
    const t = setTimeout(async () => {
      const rows = await search(query.trim(), category || undefined);
      if (live) {
        setResults(rows);
        setLoading(false);
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query, category]);
  return { results, loading };
}

/** One row: Open / Request sent / Request to join. */
export function CommunityAction({
  community,
  mine,
  onOpen,
  onRequest,
}: {
  community: PublicCommunity;
  mine?: CommunityInfo;
  onOpen: (slug: string) => void;
  onRequest: (slug: string) => void | Promise<unknown>;
}) {
  if (mine?.status === "approved")
    return (
      <button className="button-primary" onClick={() => onOpen(community.slug)}>
        Open <ArrowRight size={14} />
      </button>
    );
  if (mine)
    return (
      <button className="button-secondary" disabled>
        Request sent
      </button>
    );
  return (
    <button className="button-light" onClick={() => onRequest(community.slug)}>
      Request to join
    </button>
  );
}

export function CommunityDirectory({
  mine,
  search,
  onOpen,
  onRequest,
  onSetup,
}: {
  mine: CommunityInfo[];
  search: (q: string, category?: string) => Promise<PublicCommunity[]>;
  onOpen: (slug: string) => void;
  onRequest: (slug: string) => void | Promise<unknown>;
  onSetup: () => void;
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const { results, loading } = useCommunitySearch(q, search, 0, category);
  return (
    <div className="guided-page community-directory">
      <span className="eyebrow">COMMUNITY DIRECTORY</span>
      <h1>Find your school or community.</h1>
      <p>
        These communities have chosen to be listed. Request to join and the
        owner will approve you. Private communities are not shown here.
      </p>
      <div className={`community-layout ${mine.length > 0 ? "has-aside" : ""}`}>
        <div className="community-main">
      <label className="community-search">
        <Search size={16} />
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search by school name…"
          autoFocus
        />
      </label>
      <div className="category-chips" role="radiogroup" aria-label="Category">
        {[{ id: "", label: "All" }, ...CATEGORIES].map(c => (
          <button
            key={c.id || "all"}
            role="radio"
            aria-checked={category === c.id}
            className={category === c.id ? "selected" : ""}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      {loading && !results.length && <p className="planner-empty">Searching…</p>}
      {!loading && !results.length && (
        <div className="empty-state">
          <h3>{q.trim() ? "No listed community matches that name." : "No communities are listed yet."}</h3>
          <p>Can’t find yours? Set it up and invite your batchmates.</p>
          <button className="button-primary" onClick={onSetup}>
            Set up an alumni community <ArrowRight size={15} />
          </button>
        </div>
      )}
      <ul className="community-list">
        {results.map(c => (
          <li key={c.id}>
            <span className="community-seal">{c.name.slice(0, 1).toUpperCase()}</span>
            <div>
              <b>{c.name}</b>
              <small>
                {categoryLabel(c.category)} · <UsersRound size={12} /> {c.members} {c.members === 1 ? "member" : "members"}
              </small>
            </div>
            <CommunityAction
              community={c}
              mine={mine.find(m => m.id === c.id)}
              onOpen={onOpen}
              onRequest={onRequest}
            />
          </li>
        ))}
      </ul>
        </div>
        {mine.length > 0 && (
          <aside className="community-aside" aria-label="Your communities">
            <section className="my-communities">
          <span className="eyebrow">YOUR COMMUNITIES</span>
          <ul className="community-list">
            {mine.map(c => (
              <li key={c.id}>
                <span className="community-seal">{c.schoolName.slice(0, 1).toUpperCase()}</span>
                <div>
                  <b>{c.schoolName}</b>
                  <small>
                    {categoryLabel(c.category)} ·{" "}
                    {c.status === "pending" ? "Waiting for approval" : c.role === "owner" ? "You are the owner" : "Member"}
                  </small>
                </div>
                <button
                  className={c.status === "approved" ? "button-primary" : "button-secondary"}
                  onClick={() => onOpen(c.slug)}
                >
                  {c.status === "approved" ? "Open" : "View"} <ArrowRight size={14} />
                </button>
              </li>
            ))}
          </ul>
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
