/**
 * Turns whatever a person pastes (Messenger link, Facebook profile link or a
 * plain Facebook username) into one safe https link that opens Messenger.
 * Returns "" for empty input and null when the input isn't recognised.
 */
const RESERVED = new Set([
  "groups", "pages", "events", "watch", "marketplace", "share", "photo",
  "photos", "story.php", "permalink.php", "login", "profile", "people",
  "sharer", "sharer.php", "dialog", "plugins", "hashtag", "gaming", "reel",
  "stories", "posts", "videos", "friends", "messages", "help", "policies",
]);
const NAME = /^[A-Za-z0-9._-]{1,100}$/;

export function normalizeMessenger(input: string): string | null | "" {
  const raw = input.trim();
  if (!raw) return "";
  if (!/^[a-z]+:\/\//i.test(raw) && NAME.test(raw) && raw.length >= 5)
    return `https://m.me/${raw}`;
  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname
    .toLowerCase()
    .replace(/^(www|web|mobile)\./, "")
    .replace(/^m\.(?=[^.]+\.)/, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "m.me" && parts[0] && NAME.test(parts[0]))
    return `https://m.me/${parts[0]}`;
  if (host === "messenger.com" && parts[0] === "t" && parts[1] && NAME.test(parts[1]))
    return `https://www.messenger.com/t/${parts[1]}`;
  if (host === "facebook.com" || host === "fb.com" || host === "fb.me") {
    if (parts[0] === "profile.php") {
      const id = url.searchParams.get("id") ?? "";
      return /^\d{5,30}$/.test(id) ? `https://m.me/${id}` : null;
    }
    const first = parts[0] ?? "";
    if (first && !RESERVED.has(first.toLowerCase()) && NAME.test(first))
      return `https://m.me/${first}`;
  }
  return null;
}

export const MESSENGER_HELP =
  "Paste your Facebook profile link, a m.me link, or your Facebook username.";
