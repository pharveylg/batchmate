import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { FieldError } from "@/components/UiStates";
import { AttendanceFields } from "@/components/AttendanceFields";
import { emptyAttendance, type Attendance } from "@/lib/attendance";
import { friendlyError } from "@/lib/errors";
import { InstallGuide } from "@/components/InstallGuide";
import "@/pages/reunion.css";

export type AuthInfo = {
  userId: string;
  email: string;
  name: string;
  /** Batch and section entered on the sign-up form, used to build the profile without a second step. */
  signup?: { year: number; section: string; attendance?: Attendance };
  signOut: () => void;
};

/** Shows sign-in / sign-up until there is a session, then renders the app. */
export function AuthGate({ children }: { children: (auth: AuthInfo) => ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const hadSession = useRef(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // a sign-out nobody asked for means the session expired
      if (event === "SIGNED_OUT" && hadSession.current) {
        let manual = false;
        try {
          manual = Boolean(window.sessionStorage.getItem("batchmate:signing-out"));
          window.sessionStorage.removeItem("batchmate:signing-out");
        } catch { /* ignore */ }
        if (!manual) setExpired(true);
      }
      hadSession.current = Boolean(next);
      if (next) setExpired(false);
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // make sure the signed-in user has a Batchmate profile row
  useEffect(() => {
    if (!session) {
      setProfileReady(false);
      return;
    }
    const meta = session.user.user_metadata ?? {};
    const name =
      (meta.display_name as string | undefined) ||
      (meta.full_name as string | undefined) ||
      (meta.name as string | undefined) ||
      session.user.email?.split("@")[0] ||
      "Member";
    supabase
      .from("profiles")
      .upsert({ user_id: session.user.id, display_name: name }, { onConflict: "user_id", ignoreDuplicates: true })
      .then(() => setProfileReady(true));
  }, [session]);

  if (!supabaseConfigured) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <img className="auth-logo" src="/assets/batchmate-logo.png" alt="myBatchMate" />
          <h1>
            <i style={{ color: "#e0a800" }}>my</i>BatchMate
          </h1>
          <p>
            This deployment is missing its Supabase settings (
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>).
          </p>
        </div>
      </div>
    );
  }
  if (!ready) return <div className="auth-page" />;
  if (!session)
    return (
      <SignIn
        notice={
          expired
            ? "Your session expired. Please sign in again. Anything you were typing is saved as a draft on this device."
            : ""
        }
      />
    );
  if (!profileReady) return <div className="auth-page" />;

  return (
    <>
      {children({
        userId: session.user.id,
        email: session.user.email ?? "",
        name:
          (session.user.user_metadata?.display_name as string | undefined) ||
          session.user.email?.split("@")[0] ||
          "Member",
        signup: (() => {
          const m = session.user.user_metadata ?? {};
          const year = Number(m.batch_year);
          return Number.isInteger(year) && year >= 1900 && year <= 2100
            ? {
                year,
                section: String(m.section ?? ""),
                attendance: {
                  attendance: m.attendance === "studied" ? "studied" : "graduated",
                  yearsAtSchool: String(m.years_at_school ?? ""),
                  wentOnTo: String(m.went_on_to ?? ""),
                  hidden: false,
                } as Attendance,
              }
            : undefined;
        })(),
        signOut: () => {
          try { window.sessionStorage.setItem("batchmate:signing-out", "1"); } catch { /* ignore */ }
          return supabase.auth.signOut();
        },
      })}
    </>
  );
}

function SignIn({ notice = "" }: { notice?: string }) {
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [installOpen, setInstallOpen] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [att, setAtt] = useState<Attendance>(emptyAttendance());
  const [credBad, setCredBad] = useState(false);
  const viewName = mode === "up" ? "Create your account" : mode === "reset" ? "Reset your password" : "Sign in";
  useEffect(() => {
    document.title = `${viewName} · myBatchMate`;
  }, [viewName]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  return (
    <main className="auth-page">
      <form
        className="auth-card"
        onSubmit={async event => {
          event.preventDefault();
          setBusy(true);
          setError("");
          setMessage("");
          setEmailError("");
          setPasswordError("");
          const f = new FormData(event.currentTarget);
          const email = String(f.get("email") ?? "").trim();
          const password = String(f.get("password") ?? "");
          try {
            if (mode === "reset") {
              const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin,
              });
              if (error) throw error;
              setMessage("If that email has an account, a reset link is on its way.");
            } else if (mode === "up") {
              const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                  data: {
                    display_name: String(f.get("name") ?? "").trim(),
                    batch_year: Number(f.get("year")),
                    section: String(f.get("section") ?? "").trim(),
                    attendance: att.attendance,
                    years_at_school: att.attendance === "studied" ? att.yearsAtSchool.trim() : "",
                    went_on_to: att.attendance === "studied" ? att.wentOnTo.trim() : "",
                  },
                  emailRedirectTo: window.location.href,
                },
              });
              if (error) throw error;
              if (!data.session) setMessage("Check your email to confirm your account. Your profile is created automatically when you sign in.");
            } else {
              const { error } = await supabase.auth.signInWithPassword({ email, password });
              if (error) throw error;
            }
          } catch (e: any) {
            const msg: string = e?.message ?? "Something went wrong";
            if (/invalid login credentials/i.test(msg)) {
              setCredBad(true);
              setPasswordError("That email and password don’t match. Check them, or use “Forgot password” below.");
            } else if (/already (registered|been registered)|user already/i.test(msg)) {
              setEmailError("This email already has an account. Sign in instead, or reset your password.");
            } else if (/password/i.test(msg) && /(weak|short|least|characters)/i.test(msg)) {
              setPasswordError(msg);
            } else if (/valid email|invalid email|email address.*invalid/i.test(msg)) {
              setEmailError("Please enter a valid email address.");
            } else if (/not confirmed/i.test(msg)) {
              setEmailError("This email isn’t confirmed yet. Open the confirmation message we sent, or sign in with Google.");
            } else if (/rate limit/i.test(msg)) {
              setError("Too many confirmation emails were sent in the last hour. Please try again in a little while, or sign in with Google.");
            } else {
              setError(friendlyError(msg));
            }
          } finally {
            setBusy(false);
          }
        }}
      >
        <img className="auth-logo" src="/assets/batchmate-logo.png" alt="myBatchMate" />
          <h1>
            <i style={{ color: "#e0a800" }}>my</i>BatchMate
          </h1>
        <h2 className="sr-only">{viewName}</h2>
        {mode !== "reset" && (
          <p className="auth-pitch">
            A private place for your school’s alumni: find classmates, plan reunions and remember the teachers who shaped you.
          </p>
        )}
        <p className="auth-sub">
          {mode === "up"
            ? "Create your account and profile in one go."
            : mode === "reset"
              ? "Reset your password."
              : "Sign in to your alumni community."}
        </p>
        {mode !== "reset" && (
          <>
            <button
              type="button"
              className="button-secondary google-btn"
              disabled={busy}
              onClick={async () => {
                setError("");
                const { error } = await supabase.auth.signInWithOAuth({
                  provider: "google",
                  options: { redirectTo: window.location.href },
                });
                if (error) setError(error.message);
              }}
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
              </svg>
              Continue with Google
            </button>
            <div className="auth-or">
              <span>or use email</span>
            </div>
          </>
        )}
        {notice && <p className="auth-error" role="alert">{notice}</p>}
        {mode === "up" && (
          <label>
            YOUR NAME
            <input name="name" required maxLength={120} autoComplete="name" />
          </label>
        )}
        {mode === "up" && <AttendanceFields value={att} onChange={setAtt} />}
        {mode === "up" && (
          <div className="create-form-row">
            <label>
              BATCH YEAR
              <input
                name="year"
                required
                inputMode="numeric"
                pattern="(19|20)[0-9]{2}"
                maxLength={4}
                placeholder="e.g. 1998"
                title="Four-digit year, like 1998"
              />
              <small className="auth-hint">
                {att.attendance === "studied" ? "Class you were with (year it graduated)" : "Year you graduated"}
              </small>
            </label>
            <label>
              SECTION
              <input name="section" maxLength={80} placeholder="Optional" />
            </label>
          </div>
        )}
        <label>
          EMAIL
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            aria-invalid={Boolean(emailError) || credBad}
            aria-describedby={emailError ? "auth-email-error" : undefined}
            onChange={() => {
              setEmailError("");
              setCredBad(false);
            }}
          />
          <FieldError id="auth-email-error" message={emailError} />
        </label>
        {mode !== "reset" && (
          <label>
            PASSWORD
            <span className="pw-field">
              <input
                name="password"
                type={showPw ? "text" : "password"}
                required
                minLength={8}
                autoComplete={mode === "up" ? "new-password" : "current-password"}
                aria-invalid={Boolean(passwordError) || credBad}
                aria-describedby={[passwordError ? "auth-password-error" : "", mode === "up" ? "auth-pw-hint" : ""].filter(Boolean).join(" ") || undefined}
                onChange={() => {
                  setPasswordError("");
                  setCredBad(false);
                }}
              />
              <button
                type="button"
                className="pw-toggle"
                aria-label={showPw ? "Hide password" : "Show password"}
                aria-pressed={showPw}
                onClick={() => setShowPw(v => !v)}
              >
                {showPw ? "Hide" : "Show"}
              </button>
            </span>
            {mode === "up" && (
              <small className="auth-hint" id="auth-pw-hint">
                At least 8 characters.
              </small>
            )}
            <FieldError id="auth-password-error" message={passwordError} />
          </label>
        )}
        {mode === "up" && (
          <p className="auth-note">
            Heads up: whoever first sets up a school community becomes its owner, and
            whoever first creates a batch space becomes that space’s admin. You’ll be
            told when that’s you.
          </p>
        )}
        {error && <p className="auth-error">{error}</p>}
        {message && <p className="auth-message">{message}</p>}
        <button className="button-primary" disabled={busy} type="submit">
          {busy ? "Please wait…" : mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}
        </button>
        <div className="auth-links">
          <button type="button" onClick={() => setInstallOpen(true)}>
            Install on your phone
          </button>
          {mode !== "in" && (
            <button type="button" onClick={() => setMode("in")}>
              Back to sign in
            </button>
          )}
          {mode === "in" && (
            <>
              <button type="button" onClick={() => setMode("up")}>
                Create an account
              </button>
              <button type="button" onClick={() => setMode("reset")}>
                Forgot password?
              </button>
            </>
          )}
        </div>
        <p className="auth-legal">
          <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
        </p>
      </form>
      {installOpen && <InstallGuide onClose={() => setInstallOpen(false)} />}
    </main>
  );
}
