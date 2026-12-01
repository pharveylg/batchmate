/** Turns raw database or network errors into a cause plus something the person can do. */
export function friendlyError(raw: unknown): string {
  const msg = String((raw as { message?: string })?.message ?? raw ?? "");
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg))
    return "We couldn’t reach the server. Check your internet connection and try again.";
  if (/row-level security|permission denied|not allowed|only an? (organizer|admin|owner)|cannot review|cannot move|needs admin approval/i.test(msg)) {
    // messages we wrote ourselves are already clear
    if (/^(only|you cannot|renaming|a record|a space)/i.test(msg)) return msg;
    return "You don’t have permission to do that. Ask the school owner or a batch organizer, or send a note from the Feedback page.";
  }
  if (/jwt|token.*expired|not signed in|sign in first|invalid refresh/i.test(msg))
    return "Your session has expired. Please sign in again. Anything you typed is saved as a draft.";
  if (/duplicate key|already exists|23505/i.test(msg))
    return "That already exists. Search for it first, or choose a different name.";
  if (/daily limit/i.test(msg)) return msg;
  return msg || "Something went wrong. Please try again.";
}
