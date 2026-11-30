import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** True when the public Supabase settings are present at build time. */
export const supabaseConfigured = Boolean(url && key);

// Batchmate's tables live in their own `batchmate` schema.
export const supabase = createClient(
  url ?? "http://localhost:54321",
  key ?? "missing-key",
  { db: { schema: "batchmate" } }
);
