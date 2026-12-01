import { useEffect, useState } from "react";
import { Download, Share, SquarePlus, EllipsisVertical, X } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// Chrome on Android fires this once, early; keep it so the button can use it later.
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferred = e as InstallEvent;
    listeners.forEach(l => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach(l => l());
  });
}

type Platform = "ios" | "android";

function detect(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(ua) || iPadOS ? "ios" : "android";
}

export const isInstalled = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

export function InstallGuide({ onClose }: { onClose: () => void }) {
  const [platform, setPlatform] = useState<Platform>(detect);
  const [, force] = useState(0);
  const installed = isInstalled();

  useEffect(() => {
    const l = () => force(n => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="create-modal install-guide" role="dialog" aria-modal="true" aria-labelledby="install-heading">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <span className="eyebrow">GET THE APP</span>
        <h2 id="install-heading">Put myBatchMate on your home screen.</h2>
        <p>
          It opens like a regular app, full screen, with no app store needed. It’s the same
          website, so it always stays up to date.
        </p>
        {installed && <p className="auth-message">You’re already using the installed app.</p>}

        <div className="install-tabs" role="tablist">
          <button role="tab" aria-selected={platform === "ios"} className={platform === "ios" ? "selected" : ""} onClick={() => setPlatform("ios")}>
            iPhone &amp; iPad
          </button>
          <button role="tab" aria-selected={platform === "android"} className={platform === "android" ? "selected" : ""} onClick={() => setPlatform("android")}>
            Android
          </button>
        </div>

        {platform === "ios" ? (
          <ol className="install-steps">
            <li>
              <span>1</span>
              <p>
                Open this page in <b>Safari</b>. Other iOS browsers can’t add it, so if you
                got the link in Messenger or another app, tap its “Open in Safari” option.
              </p>
            </li>
            <li>
              <span>2</span>
              <p>
                Tap the <b>Share</b> button <Share size={15} className="install-glyph" /> at the
                bottom of the screen (top right on iPad).
              </p>
            </li>
            <li>
              <span>3</span>
              <p>
                Scroll down and tap <b>Add to Home Screen</b> <SquarePlus size={15} className="install-glyph" />.
              </p>
            </li>
            <li>
              <span>4</span>
              <p>
                Tap <b>Add</b>. The myBatchMate icon now sits on your home screen.
              </p>
            </li>
          </ol>
        ) : (
          <>
            {deferred && !installed && (
              <button
                className="button-primary install-now"
                onClick={async () => {
                  if (!deferred) return;
                  await deferred.prompt();
                  await deferred.userChoice;
                  deferred = null;
                  force(n => n + 1);
                }}
              >
                <Download size={15} /> Install now
              </button>
            )}
            <ol className="install-steps">
              <li>
                <span>1</span>
                <p>
                  Open this page in <b>Chrome</b> (Samsung Internet and Edge work too).
                </p>
              </li>
              <li>
                <span>2</span>
                <p>
                  Tap the <b>menu</b> <EllipsisVertical size={15} className="install-glyph" /> at the top right.
                </p>
              </li>
              <li>
                <span>3</span>
                <p>
                  Tap <b>Install app</b> (or <b>Add to Home screen</b>) and confirm.
                </p>
              </li>
              <li>
                <span>4</span>
                <p>
                  Open myBatchMate from your home screen or app drawer. It can also appear as
                  an install banner at the bottom of the page.
                </p>
              </li>
            </ol>
          </>
        )}
        <small className="install-note">
          You’ll stay signed in. To remove it later, press and hold the icon and choose Remove or Uninstall.
        </small>
      </section>
    </div>
  );
}
