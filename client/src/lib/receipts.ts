import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const BUCKET = "batchmate-receipts";
const POSTERS = "batchmate-posters";

/** Event posters live under the community's folder in their own private bucket. */
export async function uploadPoster(communityId: string, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${communityId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(POSTERS)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export async function removePoster(path: string) {
  await supabase.storage.from(POSTERS).remove([path]);
}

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

/** Uploads a PDF (e.g. a bank statement or official receipt) as-is. */
export async function uploadSpacePdf(spaceId: string, file: File): Promise<string> {
  const path = `${spaceId}/${crypto.randomUUID()}.pdf`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: "application/pdf", upsert: false });
  if (error) throw error;
  return path;
}

export const isPdfPath = (path: string) => path.toLowerCase().endsWith(".pdf");

export async function removeSpaceFile(path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}

/** Signed links for private images; refreshed whenever the set of paths changes. */
export function useSignedUrls(paths: string[], bucket: string = BUCKET): Record<string, string> {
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
      .from(bucket)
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
  }, [key, bucket]);
  return urls;
}
