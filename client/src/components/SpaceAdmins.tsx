import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ListSearch } from "@/components/ListSearch";
import { NoResults } from "@/components/UiStates";
import type { SpaceMember } from "@/hooks/useBatchmateData";

/** Who runs this space, and (for admins) a way to nominate others from its members. */
export function SpaceAdmins({
  members,
  meId,
  canManage,
  withProfile,
  onSetRole,
}: {
  members: SpaceMember[];
  meId: string;
  canManage: boolean;
  /** user ids that have claimed a directory profile */
  withProfile: Set<string>;
  onSetRole: (userId: string, role: "organizer" | "member") => void | Promise<unknown>;
}) {
  const [q, setQ] = useState("");
  const admins = members.filter(m => m.role === "organizer");
  const shown = members
    .filter(m => m.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(b.role === "organizer") - Number(a.role === "organizer") || a.name.localeCompare(b.name));

  return (
    <section className="space-admins home-panel">
      <div className="space-admins-head">
        <span className="space-admins-icon">
          <ShieldCheck size={18} />
        </span>
        <div>
          <span className="eyebrow">SPACE ADMINS</span>
          <h3>
            {admins.length
              ? admins.map(a => (a.userId === meId ? "You" : a.name)).join(", ")
              : "No admin yet"}
          </h3>
          <p>
            {canManage
              ? "Admins approve join requests, publish the space, run reunion plans and review photos here. You can nominate any existing member of this space."
              : "Admins approve join requests, publish the space and review photos here."}
          </p>
        </div>
      </div>
      {members.length > 6 && (
        <ListSearch value={q} onChange={setQ} placeholder="Search members of this space…" />
      )}
      {q.trim() && !shown.length ? (
        <NoResults query={q} noun="space members" onClear={() => setQ("")} />
      ) : (
        <ul className="space-admin-list">
          {shown.map(m => (
            <li key={m.userId}>
              <span className="space-admin-name">
                <b>{m.name}</b>
                {m.userId === meId && <small>You</small>}
                {!withProfile.has(m.userId) && (
                  <small className="no-profile-tag" title="Not in the directory, Yearbook or map until they create a profile">
                    No profile yet
                  </small>
                )}
              </span>
              {m.role === "organizer" && <span className="space-admin-badge">Admin</span>}
              {canManage && (
                <button
                  className="button-secondary"
                  onClick={() => {
                    if (m.role === "organizer") {
                      if (
                        window.confirm(
                          m.userId === meId
                            ? "Step down as admin of this space?"
                            : `Remove ${m.name} as admin of this space?`
                        )
                      )
                        onSetRole(m.userId, "member");
                    } else {
                      if (window.confirm(`Make ${m.name} an admin of this space?`))
                        onSetRole(m.userId, "organizer");
                    }
                  }}
                >
                  {m.role === "organizer"
                    ? m.userId === meId
                      ? "Step down"
                      : "Remove admin"
                    : "Make admin"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
