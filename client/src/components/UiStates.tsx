import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, SearchX, WifiOff } from "lucide-react";

/** Full-page loading: keeps moving, and says so when the connection is slow. */
export function LoadingScreen({ onRetry }: { onRetry?: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const steps = [
    "Signing you in…",
    "Loading your community…",
    "Fetching people and photos…",
  ];
  const step = steps[Math.min(Math.floor(seconds / 2), steps.length - 1)];
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <img src="/assets/batchmate-logo.png" alt="" />
      <div className="loading-bar">
        <span />
      </div>
      <p>{step}</p>
      {seconds >= 8 && (
        <div className="loading-slow">
          <p>This is taking longer than usual. Your connection may be slow.</p>
          {onRetry && (
            <button className="button-secondary" onClick={onRetry}>
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Tells people when they are offline, instead of leaving screens blank or broken. */
export function OfflineBanner() {
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  if (online) return null;
  return (
    <div className="state-banner state-offline" role="status">
      <WifiOff size={18} />
      <div>
        <b>You’re offline.</b> You can still read what has already loaded. Changes
        can’t be saved until you reconnect.
      </div>
    </div>
  );
}

/** A load error with a clear cause and a way to recover. */
export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  if (!message) return null;
  return (
    <div className="state-banner state-error" role="alert">
      <AlertTriangle size={18} />
      <div>
        <b>We couldn’t refresh your community.</b> {message}
      </div>
      <button className="button-secondary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

/** Zero results: say what was searched and offer ways forward, never a dead end. */
export function NoResults({
  query,
  noun,
  onClear,
  children,
}: {
  query: string;
  noun: string;
  onClear: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state no-results">
      <div className="empty-icon">
        <SearchX size={22} />
      </div>
      <h3>
        No {noun} match “{query.trim()}”.
      </h3>
      <ul className="no-results-tips">
        <li>Check the spelling, or try just part of the name.</li>
        <li>Remove extra words. Searching “Maria” works better than “Maria Santos 1998”.</li>
      </ul>
      <div className="planner-actions">
        <button className="button-secondary" onClick={onClear}>
          Clear search
        </button>
        {children}
      </div>
    </div>
  );
}

/** Error text that sits directly under the field it belongs to. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <small id={id} className="field-error" role="alert">
      {message}
    </small>
  );
}
