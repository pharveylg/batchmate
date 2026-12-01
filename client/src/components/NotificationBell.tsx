import { useEffect, useRef, useState } from "react";
import {
  Bell,
  BadgeCheck,
  ImageIcon,
  MessageSquarePlus,
  PencilLine,
  UserPlus,
  UsersRound,
} from "lucide-react";

export type AppNotification = {
  id: string;
  kind: "join" | "claim" | "space" | "rename" | "photo" | "feedback" | "reply";
  title: string;
  detail?: string;
  /** Path to open (relative to the current community). */
  to: string;
};

const ICON = {
  join: UserPlus,
  claim: BadgeCheck,
  space: UsersRound,
  rename: PencilLine,
  photo: ImageIcon,
  feedback: MessageSquarePlus,
  reply: MessageSquarePlus,
} as const;

/** Bell with a count and a list of what needs attention. Closes on outside click or Escape. */
export function NotificationBell({
  items,
  onOpenItem,
}: {
  items: AppNotification[];
  onOpenItem: (n: AppNotification) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const count = items.length;
  return (
    <div className="bell-wrap" ref={wrap}>
      <button
        className="icon-button notification"
        aria-label={count ? `Notifications, ${count} need attention` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <Bell size={18} />
        {count > 0 && <b className="bell-count">{count > 9 ? "9+" : count}</b>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <b>Notifications</b>
            {count > 0 && <small>{count} need attention</small>}
          </div>
          {!count ? (
            <p className="bell-empty">You’re all caught up. New requests and feedback will show up here.</p>
          ) : (
            <ul>
              {items.slice(0, 12).map(n => {
                const Icon = ICON[n.kind];
                return (
                  <li key={n.id}>
                    <button
                      onClick={() => {
                        setOpen(false);
                        onOpenItem(n);
                      }}
                    >
                      <span className={`bell-icon bell-${n.kind}`}>
                        <Icon size={15} />
                      </span>
                      <span>
                        <b>{n.title}</b>
                        {n.detail && <small>{n.detail}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {count > 12 && <p className="bell-more">and {count - 12} more</p>}
        </div>
      )}
    </div>
  );
}
