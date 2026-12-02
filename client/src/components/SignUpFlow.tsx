import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { friendlyError } from "@/lib/errors";
import { FieldError } from "@/components/UiStates";
import { AttendanceFields } from "@/components/AttendanceFields";
import { emptyAttendance, type Attendance } from "@/lib/attendance";

/** Steps people go through, shown up front so nothing is a surprise. */
const STEPS = [
  { title: "About you", blurb: "Your name, so classmates can find you." },
  { title: "Your class", blurb: "Your batch year, so we can place you in the right batch space." },
  { title: "Your login", blurb: "An email and password to come back with." },
] as const;

type Stage = "welcome" | 0 | 1 | 2 | "done";

const YEAR_NOW = new Date().getFullYear();

/** A guided, step-by-step sign-up that tells people what to expect before they start. */
export function SignUpFlow({
  onBackToSignIn,
  onInstall,
  onGoogle,
  busyGoogle,
}: {
  onBackToSignIn: () => void;
  onInstall: () => void;
  onGoogle: () => void;
  busyGoogle: boolean;
}) {
  const [stage, setStage] = useState<Stage>("welcome");
  const [name, setName] = useState("");
  const [att, setAtt] = useState<Attendance>(emptyAttendance());
  const [year, setYear] = useState("");
  const [section, setSection] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; year?: string; email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const stepNumber = typeof stage === "number" ? stage + 1 : 0;

  // tell screen readers and the tab title where we are, and move focus to the new step
  useEffect(() => {
    const label =
      stage === "welcome" ? "Create your account" : stage === "done" ? "Check your email" : `Step ${stepNumber} of ${STEPS.length}: ${STEPS[stage as number].title}`;
    document.title = `${label} · myBatchMate`;
    headingRef.current?.focus({ preventScroll: true });
  }, [stage, stepNumber]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const validate = (which: 0 | 1 | 2) => {
    const next: typeof errors = {};
    if (which === 0) {
      if (name.trim().length < 2) next.name = "Please enter your full name.";
    }
    if (which === 1) {
      const y = Number(year);
      if (!/^\d{4}$/.test(year) || y < 1900 || y > YEAR_NOW + 6) next.year = "Enter a four-digit year, like 1998.";
    }
    if (which === 2) {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Please enter a valid email address.";
      if (password.length < 8) next.password = "Use at least 8 characters.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setBusy(true);
    setErrors({});
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: name.trim(),
            batch_year: Number(year),
            section: section.trim(),
            attendance: att.attendance,
            years_at_school: att.attendance === "studied" ? att.yearsAtSchool.trim() : "",
            went_on_to: att.attendance === "studied" ? att.wentOnTo.trim() : "",
          },
          emailRedirectTo: window.location.href,
        },
      });
      if (error) throw error;
      // with email confirmation on there is no session yet: show what happens next
      if (!data.session) setStage("done");
    } catch (e: any) {
      const msg: string = e?.message ?? "Something went wrong";
      if (/already (registered|been registered)|user already/i.test(msg)) {
        setErrors({ email: "This email already has an account. Sign in instead, or reset your password." });
      } else if (/password/i.test(msg) && /(weak|short|least|characters)/i.test(msg)) {
        setErrors({ password: msg });
      } else if (/valid email|invalid email|email address.*invalid/i.test(msg)) {
        setErrors({ email: "Please enter a valid email address." });
      } else if (/rate limit/i.test(msg)) {
        setErrors({ form: "Too many confirmation emails were sent in the last hour. Please try again in a little while, or continue with Google." });
      } else {
        setErrors({ form: friendlyError(msg) });
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResent("");
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
    if (error) setResent(/rate/i.test(error.message) ? "Please wait a little before asking again." : friendlyError(error.message));
    else {
      setResent("Sent again. It can take a minute to arrive.");
      setCooldown(45);
    }
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stage === "welcome") setStage(0);
    else if (stage === 0) validate(0) && setStage(1);
    else if (stage === 1) validate(1) && setStage(2);
    else if (stage === 2) validate(2) && void submit();
  };

  const back = () => {
    setErrors({});
    if (stage === 0) setStage("welcome");
    else if (stage === 1) setStage(0);
    else if (stage === 2) setStage(1);
    else if (stage === "done") setStage(2);
  };

  return (
    <main className="auth-page">
      <form className="auth-card signup-flow" onSubmit={onFormSubmit} noValidate>
        <img className="auth-logo" src="/assets/batchmate-logo.png" alt="myBatchMate" />

        {typeof stage === "number" && (
          <div className="signup-progress" aria-hidden="true">
            <div className="signup-progress-bar">
              <i style={{ width: `${(stepNumber / STEPS.length) * 100}%` }} />
            </div>
            <span>
              Step {stepNumber} of {STEPS.length}
            </span>
          </div>
        )}

        {stage === "welcome" && (
          <>
            <h1 ref={headingRef} tabIndex={-1} className="signup-title">
              Let’s get you in.
            </h1>
            <p className="auth-pitch">
              Create an account for your school’s private alumni community. It takes about two minutes.
            </p>
            <ol className="signup-steps" aria-label="What to expect">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="signup-num">{i + 1}</span>
                  <span>
                    <b>{s.title}</b>
                    <small>{s.blurb}</small>
                  </span>
                </li>
              ))}
              <li>
                <span className="signup-num signup-num-mail">
                  <Mail size={13} />
                </span>
                <span>
                  <b>Confirm your email</b>
                  <small>We’ll send a link. Open it and you’re in, with your profile ready.</small>
                </span>
              </li>
            </ol>
            <button className="button-primary" type="submit">
              Get started <ArrowRight size={15} />
            </button>
            <div className="auth-or">
              <span>or</span>
            </div>
            <button type="button" className="button-secondary google-btn" disabled={busyGoogle} onClick={onGoogle}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
              </svg>
              Continue with Google
            </button>
            <small className="auth-hint signup-google-note">With Google you skip these steps. We’ll ask for your batch right after.</small>
          </>
        )}

        {stage === 0 && (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="signup-title">
              What’s your name?
            </h2>
            <p className="auth-sub">Classmates look for each other by name. Only people in your school’s community can see it.</p>
            <label>
              FULL NAME
              <input
                value={name}
                onChange={e => {
                  setName(e.target.value);
                  setErrors({});
                }}
                maxLength={120}
                autoComplete="name"
                autoFocus
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "su-name-error" : undefined}
              />
              <FieldError id="su-name-error" message={errors.name} />
            </label>
          </>
        )}

        {stage === 1 && (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="signup-title">
              Which class were you part of?
            </h2>
            <p className="auth-sub">We use your batch year to place you in the matching batch space. You don’t need to have graduated.</p>
            <AttendanceFields value={att} onChange={setAtt} />
            <div className="create-form-row">
              <label>
                BATCH YEAR
                <input
                  value={year}
                  onChange={e => {
                    setYear(e.target.value.replace(/\D/g, "").slice(0, 4));
                    setErrors({});
                  }}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="e.g. 1998"
                  aria-invalid={Boolean(errors.year)}
                  aria-describedby={errors.year ? "su-year-error" : "su-year-hint"}
                />
                <small className="auth-hint" id="su-year-hint">
                  {att.attendance === "studied" ? "The year your class graduated" : "The year you graduated"}
                </small>
                <FieldError id="su-year-error" message={errors.year} />
              </label>
              <label>
                SECTION (OPTIONAL)
                <input value={section} onChange={e => setSection(e.target.value)} maxLength={80} placeholder="e.g. St. Mark" />
              </label>
            </div>
          </>
        )}

        {stage === 2 && (
          <>
            <h2 ref={headingRef} tabIndex={-1} className="signup-title">
              Create your login.
            </h2>
            <p className="auth-sub">You’ll use this to come back. We’ll send one email to confirm it’s really you.</p>
            <p className="signup-summary">
              <Check size={14} /> {name.trim()} · Batch {year}
              {section.trim() ? ` · ${section.trim()}` : ""}
              <button type="button" onClick={() => setStage(0)}>
                Edit
              </button>
            </p>
            <label>
              EMAIL
              <input
                type="email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  setErrors({});
                }}
                autoComplete="email"
                autoFocus
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "su-email-error" : undefined}
              />
              <FieldError id="su-email-error" message={errors.email} />
            </label>
            <label>
              PASSWORD
              <span className="pw-field">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value);
                    setErrors({});
                  }}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "su-pw-error" : "su-pw-hint"}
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
              <small className="auth-hint" id="su-pw-hint">
                At least 8 characters.
              </small>
              <FieldError id="su-pw-error" message={errors.password} />
            </label>
            <p className="auth-note">
              Heads up: whoever first sets up a school community becomes its owner, and whoever first creates a batch
              space becomes that space’s admin. You’ll be told when that’s you.
            </p>
          </>
        )}

        {stage === "done" && (
          <>
            <span className="signup-mail">
              <Mail size={22} />
            </span>
            <h2 ref={headingRef} tabIndex={-1} className="signup-title">
              Check your email.
            </h2>
            <p className="auth-sub">
              We sent a confirmation link to <b>{email.trim()}</b>.
            </p>
            <ol className="signup-steps" aria-label="What happens next">
              <li>
                <span className="signup-num">1</span>
                <span>
                  <b>Open the email</b>
                  <small>It can take a minute. Check your spam or promotions folder too.</small>
                </span>
              </li>
              <li>
                <span className="signup-num">2</span>
                <span>
                  <b>Tap the confirm link</b>
                  <small>It brings you back here, signed in.</small>
                </span>
              </li>
              <li>
                <span className="signup-num">3</span>
                <span>
                  <b>Your profile is ready</b>
                  <small>We place you in Batch {year}. If its admin approves new members, you’ll hear when you’re in.</small>
                </span>
              </li>
            </ol>
            <button type="button" className="button-secondary" disabled={cooldown > 0} onClick={() => void resend()}>
              {cooldown > 0 ? `Send again in ${cooldown}s` : "Send the email again"}
            </button>
            {resent && (
              <p className="auth-message" role="status">
                {resent}
              </p>
            )}
          </>
        )}

        {errors.form && (
          <p className="auth-error" role="alert">
            {errors.form}
          </p>
        )}

        {typeof stage === "number" && (
          <div className="signup-actions">
            <button type="button" className="button-secondary" onClick={back} disabled={busy}>
              <ArrowLeft size={15} /> Back
            </button>
            <button className="button-primary" type="submit" disabled={busy}>
              {busy ? "Please wait…" : stage === 2 ? "Create account" : "Next"}
              {!busy && stage !== 2 && <ArrowRight size={15} />}
            </button>
          </div>
        )}
        {stage === "done" && (
          <div className="signup-actions">
            <button type="button" className="button-secondary" onClick={back}>
              <ArrowLeft size={15} /> Use a different email
            </button>
            <button type="button" className="button-primary" onClick={onBackToSignIn}>
              I’ve confirmed it
            </button>
          </div>
        )}

        <div className="auth-links">
          <button type="button" onClick={onInstall}>
            Install on your phone
          </button>
          <button type="button" onClick={onBackToSignIn}>
            Back to sign in
          </button>
        </div>
        <p className="auth-legal">
          <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>
        </p>
      </form>
    </main>
  );
}
