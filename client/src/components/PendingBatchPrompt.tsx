import { useEffect, useState } from "react";
import { UsersRound } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Preview = { name: string; grad_year: number | null; members: number };

/**
 * Shown while a new member waits for the community owner's approval, so they are not left
 * on a dead end: they pick their batch now, and the profile and batch space follow approval.
 */
export function PendingBatchPrompt({
  slug,
  year: savedYear,
  section: savedSection,
}: {
  slug: string;
  year?: number;
  section?: string;
}) {
  const [spaces, setSpaces] = useState<Preview[] | null>(null);
  const [yearText, setYearText] = useState(savedYear ? String(savedYear) : "");
  const [section, setSection] = useState(savedSection ?? "");
  const [saved, setSaved] = useState(Boolean(savedYear));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.rpc("community_spaces_preview", { p_slug: slug }).then(({ data }) => {
      if (alive) setSpaces((data as Preview[] | null) ?? []);
    });
    return () => {
      alive = false;
    };
  }, [slug]);

  const year = Number(yearText);
  const valid = Number.isInteger(year) && year >= 1900 && year <= 2100;
  const match = valid ? (spaces ?? []).filter(s => s.grad_year === year) : [];

  return (
    <section className="pending-batch">
      <span className="eyebrow">WHILE YOU WAIT</span>
      <h3>Which batch are you?</h3>
      <p>
        Tell us now and you’ll be placed in your batch space the moment you’re approved. If it
        doesn’t exist yet, you’ll be the one to start it.
      </p>
      <div className="create-form-row">
        <label>
          BATCH (GRADUATION YEAR)
          <input
            inputMode="numeric"
            maxLength={4}
            placeholder="e.g. 1998"
            value={yearText}
            onChange={e => {
              setYearText(e.target.value.replace(/\D/g, ""));
              setSaved(false);
            }}
          />
        </label>
        <label>
          SECTION
          <input
            maxLength={80}
            placeholder="Optional"
            value={section}
            onChange={e => {
              setSection(e.target.value);
              setSaved(false);
            }}
          />
        </label>
      </div>
      {valid && spaces && (
        <div className="space-offers" aria-live="polite">
          {match.length ? (
            match.map(s => (
              <div key={s.name} className="space-offer-pending">
                <UsersRound size={16} />
                <span>
                  <b>{s.name}</b> already exists with {s.members} {s.members === 1 ? "member" : "members"}.
                  You’ll join it once you’re approved.
                </span>
              </div>
            ))
          ) : (
            <p className="space-offer-empty">
              There’s no Batch {year} space yet. After approval you’ll be asked to create it, and
              you’ll be its admin.
            </p>
          )}
        </div>
      )}
      <button
        className="button-primary"
        disabled={!valid || busy || saved}
        onClick={async () => {
          setBusy(true);
          const { error } = await supabase.auth.updateUser({
            data: { batch_year: year, section: section.trim() },
          });
          setBusy(false);
          if (!error) setSaved(true);
        }}
      >
        {saved ? "Saved" : busy ? "Saving…" : "Save my batch"}
      </button>
    </section>
  );
}
