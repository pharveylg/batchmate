import {
  Bell,
  ChevronDown,
  Command,
  Compass,
  Plus,
  Heart,
  Home,
  Landmark,
  MessageSquarePlus,
  Layers3,
  Network,
  Search,
  UsersRound,
  BookOpen,
  Menu,
  Smartphone,
  X,
} from "lucide-react";
import { useState } from "react";
import { InstallGuide } from "@/components/InstallGuide";
import { NotificationBell, type AppNotification } from "@/components/NotificationBell";
import type { ReactNode } from "react";

const navGroups = [
  {
    title: "YOUR COMMUNITY",
    links: [
      { label: "Overview", icon: Home, path: "/" },
      { label: "Alumni directory", icon: UsersRound, path: "/directory" },
      { label: "Network map", icon: Network, path: "/network" },
    ],
  },
  {
    title: "EXPLORE",
    links: [
      { label: "Batch spaces", icon: Layers3, path: "/spaces" },
      { label: "Gallery", icon: BookOpen, path: "/gallery" },
    ],
  },
  {
    title: "REMEMBER & REUNITE",
    links: [
      { label: "In memoriam", icon: Heart, path: "/memorials" },
      { label: "Homecoming", icon: Compass, path: "/homecoming" },
    ],
  },
  {
    title: "SUPPORT",
    links: [
      { label: "Faculty & staff", icon: Landmark, path: "/b/faculty" },
      { label: "Feedback", icon: MessageSquarePlus, path: "/feedback" },
    ],
  },
];

export function BatchmateShell({
  path,
  navigate,
  schoolName,
  communitySlug,
  communities = [],
  feedbackBadge = 0,
  onSchoolClick,
  schoolHint,
  userName,
  onSignOut,
  onDeleteAccount,
  notifications = [],
  onOpenNotification,
  children,
}: {
  path: string;
  navigate: (path: string) => void;
  schoolName: string;
  communitySlug?: string;
  feedbackBadge?: number;
  communities?: Array<{
    slug: string;
    schoolName: string;
    status: "pending" | "approved";
  }>;
  onSchoolClick?: () => void;
  schoolHint?: string;
  userName?: string;
  onSignOut?: () => void;
  onDeleteAccount?: () => void;
  notifications?: AppNotification[];
  onOpenNotification?: (n: AppNotification) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const pageTitle =
    navGroups.flatMap(group => group.links).find(link => link.path === path)
      ?.label ?? "Batchmate";
  const hrefFor = (destination: string) =>
    communitySlug && destination !== "/setup"
      ? `/${communitySlug}${destination === "/" ? "" : destination}`
      : destination;
  return (
    <div className="app-shell">
      {open && (
        <button
          aria-label="Close navigation"
          className="mobile-scrim"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div
          className="brand-lockup"
          onClick={() => navigate(hrefFor("/"))}
          role="button"
          tabIndex={0}
        >
          <img
            src="/assets/batchmate-logo.png"
            alt="BatchMate logo"
          />
          <span className="brand-name"><i>my</i>BatchMate</span>
        </div>
        <button
          className="school-switcher"
          onClick={onSchoolClick ?? (() => navigate("/setup"))}
        >
          <span className="school-seal">
            {schoolName.slice(0, 1).toUpperCase()}
          </span>
          <span>
            <b>{schoolName}</b>
            <small>{schoolHint ?? "Edit community name"}</small>
          </span>
          <ChevronDown size={15} />
        </button>
        <div className="nav-group">
          <div className="nav-heading">COMMUNITIES</div>
          <button
            className={`nav-item ${path === "/communities" ? "active" : ""}`}
            onClick={() => {
              navigate("/communities");
              setOpen(false);
            }}
          >
            <Search size={17} strokeWidth={1.8} />
            <span>Find communities</span>
          </button>
          <button
            className={`nav-item ${path === "/setup" ? "active" : ""}`}
            onClick={() => {
              navigate("/setup");
              setOpen(false);
            }}
          >
            <Plus size={17} strokeWidth={1.8} />
            <span>New community</span>
          </button>
        </div>
        {navGroups.map(group => (
          <div className="nav-group" key={group.title}>
            <div className="nav-heading">{group.title}</div>
            {group.links.map(({ label, icon: Icon, path: dest }) => (
              <button
                key={label}
                className={`nav-item ${path === dest ? "active" : ""}`}
                onClick={() => {
                  navigate(hrefFor(dest));
                  setOpen(false);
                }}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{label}</span>
                {label === "Homecoming" && <span className="nav-dot" />}
                {label === "Feedback" && feedbackBadge > 0 && (
                  <small className="community-pending">{feedbackBadge}</small>
                )}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-spacer" />
        <div className="sidebar-invite">
          <div className="invite-orbit">✳</div>
          <b>
            Good things grow
            <br />
            when we reconnect.
          </b>
          <p>Invite a classmate back into the circle.</p>
          <button
            onClick={() =>
              navigator.clipboard
                ?.writeText(
                  window.location.origin +
                    (communitySlug ? `/${communitySlug}` : "")
                )
                .then(() =>
                  window.dispatchEvent(new CustomEvent("batchmate:copied"))
                )
            }
          >
            Invite a classmate <span>↗</span>
          </button>
        </div>
        <button className="sidebar-install" onClick={() => setInstallOpen(true)}>
          <Smartphone size={15} /> Install the app
        </button>
        {onSignOut && (
          <button className="sidebar-signout" onClick={onSignOut}>
            <span>
              <b>{userName}</b>
              <small>Sign out</small>
            </span>
          </button>
        )}
        {onDeleteAccount && (
          <button className="sidebar-delete" onClick={onDeleteAccount}>
            Delete my account
          </button>
        )}
      </aside>
      {installOpen && <InstallGuide onClose={() => setInstallOpen(false)} />}
      <main className="main-column">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="crumb">
            <span>{schoolName}</span>
            <span className="crumb-slash">/</span>
            <strong>{pageTitle}</strong>
          </div>
          <div className="topbar-actions">
            <label className="global-search">
              <Search size={16} />
              <input
                placeholder="Search Batchmate"
                onKeyDown={e =>
                  e.key === "Enter" && navigate(hrefFor("/directory"))
                }
              />
              <kbd>
                <Command size={11} /> K
              </kbd>
            </label>
            <NotificationBell
              items={notifications}
              onOpenItem={n => {
                onOpenNotification?.(n);
                navigate(hrefFor(n.to));
              }}
            />
          </div>
        </header>
        <div className="page-content">{children}</div>
        <footer className="page-footer">
          <span>Made for the ones who made us.</span>
          <span>
            Batchmate <i>·</i> A private-first alumni circle
          </span>
        </footer>
      </main>
    </div>
  );
}

