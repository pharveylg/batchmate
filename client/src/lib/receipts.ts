import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const BUCKET = "batchmate-receipts";

/** Uploads an image (as a data URL) under the space's folder and returns its storage path. */
export async function uploadSpaceFile(spaceId: string, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${spaceId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export async function removeSpaceFile(path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}

/** Signed links for private images; refreshed whenever the set of paths changes. */
export function useSignedUrls(paths: string[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.join("|");
  useEffect(() => {
    let alive = true;
    const unique = Array.from(new Set(paths.filter(Boolean)));
    if (!unique.length) {
      setUrls({});
      return;
    }
    supabase.storage
      .from(BUCKET)
      .createSignedUrls(unique, 3600)
      .then(({ data }) => {
        if (!alive) return;
        const next: Record<string, string> = {};
        data?.forEach(d => {
          if (d.path && d.signedUrl) next[d.path] = d.signedUrl;
        });
        setUrls(next);
      });
    return () => {
      alive = false;
    };
  }, [key]);
  return urls;
}
