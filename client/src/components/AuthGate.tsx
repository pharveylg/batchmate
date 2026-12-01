import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import "@/pages/reunion.css";

export type AuthInfo = { userId: string; email: string; name: string; signOut: () => void };

/** Shows sign-in / sign-up until there is a session, then renders the app. */
export function AuthGate({ children }: { children: (auth: AuthInfo) => ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  // make sure the signed-in user has a Batchmate profile row
  useEffect(() => {
    if (!session) {
      setProfileReady(false);
      return;
    }
    const name =
      (session.user.user_metadata?.display_name as string | undefined) ||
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
  if (!session) return <SignIn />;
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
        signOut: () => supabase.auth.signOut(),
      })}
    </>
  );
}

function SignIn() {
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="auth-page">
      <form
        className="auth-card"
        onSubmit={async event => {
          event.preventDefault();
          setBusy(true);
          setError("");
          setMessage("");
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
                  data: { display_name: String(f.get("name") ?? "").trim() },
                  emailRedirectTo: window.location.origin,
                },
              });
              if (error) throw error;
              if (!data.session) setMessage("Check your email to confirm your account, then sign in.");
            } else {
              const { error } = await supabase.auth.signInWithPassword({ email, password });
              if (error) throw error;
            }
          } catch (e: any) {
            const msg: string = e?.message ?? "Something went wrong";
            setError(
              /rate limit/i.test(msg)
                ? "Too many confirmation emails were sent in the last hour. Please try again in a little while, or ask the admin for help."
                : msg
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <img className="auth-logo" src="/assets/batchmate-logo.png" alt="myBatchMate" />
          <h1>
            <i style={{ color: "#e0a800" }}>my</i>BatchMate
          </h1>
        <p className="auth-sub">
          {mode === "up"
            ? "Create your account."
            : mode === "reset"
              ? "Reset your password."
              : "Sign in to your alumni community."}
        </p>
        {mode === "up" && (
          <label>
            YOUR NAME
            <input name="name" required maxLength={120} autoComplete="name" />
          </label>
        )}
        <label>
          EMAIL
          <input name="email" type="email" required autoComplete="email" />
        </label>
        {mode !== "reset" && (
          <label>
            PASSWORD
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "up" ? "new-password" : "current-password"}
            />
          </label>
        )}
        {error && <p className="auth-error">{error}</p>}
        {message && <p className="auth-message">{message}</p>}
        <button className="button-primary" disabled={busy} type="submit">
          {busy ? "Please wait…" : mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}
        </button>
        <div className="auth-links">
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
      </form>
    </div>
  );
}
