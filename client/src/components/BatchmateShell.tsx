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
import { useEffect, useRef, useState } from "react";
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
      ?.label ?? "myBatchMate";
  const searchRef = useRef<HTMLInputElement>(null);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

  // each page gets its own tab title
  useEffect(() => {
    document.title = Array.from(new Set([pageTitle, schoolName, "myBatchMate"])).join(" · ");
  }, [pageTitle, schoolName]);

  // Ctrl/⌘ + K focuses the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const hrefFor = (destination: string) =>
    communitySlug && destination !== "/setup"
      ? `/${communitySlug}${destination === "/" ? "" : destination}`
      : destination;
  /** Normal links: plain click navigates inside the app; ctrl/middle click still opens a new tab. */
  const go = (e: React.MouseEvent, to: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(to);
    setOpen(false);
  };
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
        <nav aria-label="Main">
        <div className="nav-group">
          <div className="nav-heading">COMMUNITIES</div>
          <a
            href="/communities"
            className={`nav-item ${path === "/communities" ? "active" : ""}`}
            aria-current={path === "/communities" ? "page" : undefined}
            onClick={e => go(e, "/communities")}
          >
            <Search size={17} strokeWidth={1.8} />
            <span>Find school/community</span>
          </a>
          <a
            href="/setup"
            className={`nav-item ${path === "/setup" ? "active" : ""}`}
            aria-current={path === "/setup" ? "page" : undefined}
            onClick={e => go(e, "/setup")}
          >
            <Plus size={17} strokeWidth={1.8} />
            <span>New community</span>
          </a>
        </div>
        {navGroups.map(group => (
          <div className="nav-group" key={group.title}>
            <div className="nav-heading">{group.title}</div>
            {group.links.map(({ label, icon: Icon, path: dest }) => (
              <a
                key={label}
                href={hrefFor(dest)}
                className={`nav-item ${path === dest ? "active" : ""}`}
                aria-current={path === dest ? "page" : undefined}
                onClick={e => go(e, hrefFor(dest))}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{label}</span>
                {label === "Homecoming" && <span className="nav-dot" />}
                {label === "Feedback" && feedbackBadge > 0 && (
                  <small className="community-pending">{feedbackBadge}</small>
                )}
              </a>
            ))}
          </div>
        ))}
        </nav>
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
                ref={searchRef}
                aria-label="Search myBatchMate"
                placeholder="Search myBatchMate"
                onKeyDown={e =>
                  e.key === "Enter" && navigate(hrefFor("/directory"))
                }
              />
              <kbd aria-hidden="true">
                {isMac ? <Command size={11} /> : "Ctrl"} K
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
            myBatchMate <i>·</i> A private-first alumni circle
          </span>
        </footer>
      </main>
    </div>
  );
}

