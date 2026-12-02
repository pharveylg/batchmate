import { avatarFor, type Person, type Space } from "@/data/types";
import type { SpaceMember } from "@/hooks/useBatchmateData";
import { sameName, similarName } from "@/lib/names";

/**
 * Directory profiles plus a placeholder for each space member who hasn't made a
 * profile yet, so everyone in a batch space shows up on its maps.
 */
export function buildMapPeople(
  spaces: Space[],
  spaceMembers: Record<string, SpaceMember[]>,
  people: Person[]
): Person[] {
  const out: Person[] = [...people];
  const claimed = new Set(people.filter(p => p.claimedBy).map(p => p.claimedBy as string));
  const seen = new Set<string>();
  spaces.forEach(sp => {
    const year = Number(sp.year);
    if (!Number.isInteger(year)) return;
    (spaceMembers[sp.id] ?? []).forEach(m => {
      if (claimed.has(m.userId) || seen.has(m.userId)) return;
      const batch = `Batch ${year}`;
      if (people.some(p => p.batch === batch && similarName(p.name, m.name))) return;
      seen.add(m.userId);
      out.push({
        id: `member:${m.userId}`,
        name: m.name,
        nickname: m.name.split(" ")[0],
        role: "Member · profile not created yet",
        company: "",
        batch,
        year,
        section: "",
        city: "",
        industry: "",
        image: avatarFor(m.name),
        initials: m.name.slice(0, 2).toUpperCase(),
        color: "blue",
        bio: "",
        spaceId: sp.id,
      });
    });
  });
  return out;
}
