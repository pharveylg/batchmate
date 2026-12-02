import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { Memory } from "@/data/gallery";
import type { Reunion } from "@/data/reunion";
import { friendlyError } from "@/lib/errors";
import { sameName } from "@/lib/names";
import { avatarFor, slugify, type Person, type Space } from "@/data/types";
import { supabase } from "@/lib/supabase";

export type Membership = { role: "organizer" | "member"; status: "pending" | "approved" };
export type JoinRequest = { spaceId: string; userId: string; name: string };
export type CommunityInfo = { id: string; slug: string; schoolName: string; status: "pending" | "approved"; role: "owner" | "member"; published: boolean; category: string; isMember: boolean; autoApprove: boolean };
export type PublicCommunity = { id: string; name: string; slug: string; members: number; category: string };
export type ClaimRequest = { id: string; personId: string; userId: string; name: string };
export type RenameRequest = { id: string; communityId: string; currentName: string; newName: string };
export type FeedbackItem = {
  id: string;
  kind: "feature" | "bug" | "note";
  message: string;
  status: "new" | "seen" | "done";
  adminReply?: string;
  createdAt: number;
  mine: boolean;
  authorName: string;
  communityName?: string;
};
export type SpaceMember = { userId: string; name: string; role: "organizer" | "member" };
export type CommunityRequest = { communityId: string; userId: string; name: string };

type Row = Record<string, any>;

async function signUrls(bucket: string, paths: string[]) {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  const map: Record<string, string> = {};
  if (!unique.length) return map;
  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 3600);
  data?.forEach(d => {
    if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
  });
  return map;
}

async function uploadDataUrl(bucket: string, userId: string, dataUrl: string) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map(p => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

import { attendanceColumns, attendanceOf, emptyAttendance, type Attendance } from "@/lib/attendance";

function toPerson(r: Row, url?: string, messenger?: string): Person {
  const faculty = r.kind === "faculty";
  const name: string = r.full_name;
  return {
    id: r.id,
    name,
    nickname: r.nickname || name.split(" ")[0],
    role: r.role_title || (faculty ? "Faculty & Staff" : "Alumni member"),
    company: r.company ?? "",
    batch: faculty ? "Faculty" : `Batch ${r.batch_year}`,
    year: r.batch_year ?? new Date().getFullYear(),
    section: r.section ?? "",
    city: r.city ?? "",
    industry: r.industry ?? "",
    image: url ?? avatarFor(name),
    initials: initialsOf(name),
    color: "blue",
    bio: r.bio ?? "",
    birthYear: r.birth_year ?? undefined,
    mentor: r.adviser ?? undefined,
    memorial: r.death_year != null,
    deathYear: r.death_year ?? undefined,
    service: r.service ?? undefined,
    department: r.department ?? undefined,
    spaceId: r.space_id ?? undefined,
    communityId: r.community_id ?? undefined,
    messenger,
    createdBy: r.created_by ?? undefined,
    claimedBy: r.claimed_by ?? undefined,
    attendance: r.attendance === "studied" ? "studied" : "graduated",
    yearsAtSchool: r.years_at_school ?? undefined,
    wentOnTo: r.went_on_to ?? undefined,
    attendanceHidden: Boolean(r.attendance_hidden),
  };
}

type Data = {
  loaded: boolean;
  isAdmin: boolean;
  people: Person[];
  communities: CommunityInfo[];
  communityRequests: CommunityRequest[];
  myClaims: Record<string, string>;
  claimRequests: ClaimRequest[];
  renameRequests: RenameRequest[];
  feedback: FeedbackItem[];
  spaces: Space[];
  memories: Memory[];
  reunionsById: Record<string, Reunion>;
  homecomingBy: Record<string, Reunion>;
  memberships: Record<string, Membership>;
  requests: JoinRequest[];
  spaceMembers: Record<string, SpaceMember[]>;
};

const EMPTY: Data = {
  loaded: false,
  isAdmin: false,
  people: [],
  communities: [],
  communityRequests: [],
  myClaims: {},
  claimRequests: [],
  renameRequests: [],
  feedback: [],
  spaces: [],
  memories: [],
  reunionsById: {},
  homecomingBy: {},
  memberships: {},
  requests: [],
  spaceMembers: {},
};

/** Loads Batchmate data from Supabase (filtered by row-level security) and exposes actions. */
export function useBatchmateData(userId: string) {
  const [data, setData] = useState<Data>(EMPTY);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [peopleQ, spacesQ, membersQ, memoriesQ, reunionsQ, homeQ, adminQ, communitiesQ, cmQ, contactsQ, claimsQ, renameQ, feedbackQ] =
        await Promise.all([
          supabase.from("people").select("*").is("deleted_at", null).order("created_at", { ascending: false }).limit(2000),
          supabase.from("spaces").select("*").is("deleted_at", null).order("created_at", { ascending: true }),
          supabase.from("space_members").select("*"),
          supabase.from("memories").select("*").is("deleted_at", null).order("created_at", { ascending: false }).limit(500),
          supabase.from("reunions").select("*"),
          supabase.from("homecoming").select("*"),
          supabase.rpc("am_i_admin"),
          supabase.from("communities").select("*").order("created_at", { ascending: true }),
          supabase.from("community_members").select("*"),
          supabase.from("person_contacts").select("person_id, messenger_url"),
          supabase.from("person_claims").select("*"),
          supabase.from("community_rename_requests").select("*").eq("status", "pending"),
          supabase.from("feedback").select("*").order("created_at", { ascending: false }).limit(200),
        ]);
      for (const q of [peopleQ, spacesQ, membersQ, memoriesQ, reunionsQ, homeQ, communitiesQ, cmQ]) {
        if (q.error) throw q.error;
      }

      const avatarUrls = await signUrls(
        "batchmate-avatars",
        (peopleQ.data ?? []).map(r => r.photo_path).filter(Boolean)
      );
      const memoryUrls = await signUrls(
        "batchmate-memories",
        (memoriesQ.data ?? []).map(r => r.photo_path)
      );
      const coverUrls = await signUrls(
        "batchmate-avatars",
        (spacesQ.data ?? []).map(r => r.cover_path).filter(Boolean)
      );

      const members = (membersQ.data ?? []) as Row[];
      const memberships: Record<string, Membership> = {};
      const counts: Record<string, number> = {};
      members.forEach(m => {
        if (m.user_id === userId) memberships[m.space_id] = { role: m.role, status: m.status };
        if (m.status === "approved") counts[m.space_id] = (counts[m.space_id] ?? 0) + 1;
      });

      // who belongs to each space (names are visible to fellow members)
      const approvedRows = members.filter(m => m.status === "approved");
      let memberNames: Record<string, string> = {};
      if (approvedRows.length) {
        const { data: mprofs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", Array.from(new Set(approvedRows.map(m => m.user_id))));
        memberNames = Object.fromEntries((mprofs ?? []).map(p => [p.user_id, p.display_name]));
      }
      const spaceMembers: Record<string, SpaceMember[]> = {};
      approvedRows.forEach(m => {
        (spaceMembers[m.space_id] ??= []).push({
          userId: m.user_id,
          name: memberNames[m.user_id] || "Member",
          role: m.role,
        });
      });

      const spaces: Space[] = (spacesQ.data ?? []).map(s => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        detail: s.detail || "A private circle for this batch.",
        members: counts[s.id] ?? 0,
        year: s.grad_year ? String(s.grad_year) : "All years",
        published: s.published,
        autoJoin: s.auto_join ?? true,
        communityId: s.community_id,
        tint: "blue",
        image: s.cover_path ? coverUrls[s.cover_path] ?? "" : "",
        tag: "",
      }));
      const spaceName = Object.fromEntries(spaces.map(s => [s.id, s.name]));

      // join requests waiting on spaces I organize
      const pending = members.filter(
        m => m.status === "pending" && memberships[m.space_id]?.role === "organizer" && memberships[m.space_id]?.status === "approved"
      );
      let requests: JoinRequest[] = [];
      if (pending.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", pending.map(p => p.user_id));
        const names = Object.fromEntries((profs ?? []).map(p => [p.user_id, p.display_name]));
        requests = pending.map(p => ({
          spaceId: p.space_id,
          userId: p.user_id,
          name: names[p.user_id] || "Unnamed member",
        }));
      }

      const cmRows = (cmQ.data ?? []) as Row[];
      const myRows = Object.fromEntries(cmRows.filter(m => m.user_id === userId).map(m => [m.community_id, m]));
      const pendingCm = cmRows.filter(m => m.status === "pending" && m.user_id !== userId);
      let communityRequests: CommunityRequest[] = [];
      if (pendingCm.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", pendingCm.map(p => p.user_id));
        const cnames = Object.fromEntries((profs ?? []).map(p => [p.user_id, p.display_name]));
        communityRequests = pendingCm.map(p => ({
          communityId: p.community_id,
          userId: p.user_id,
          name: cnames[p.user_id] || "Unnamed member",
        }));
      }

      const messengerBy: Record<string, string> = Object.fromEntries(
        ((contactsQ.data ?? []) as Row[]).filter(c => c.messenger_url).map(c => [c.person_id, c.messenger_url])
      );
      const claimRows = (claimsQ.data ?? []) as Row[];
      const myClaims: Record<string, string> = Object.fromEntries(
        claimRows.filter(c => c.user_id === userId).map(c => [c.person_id, c.status])
      );
      const pendingClaims = claimRows.filter(c => c.status === "pending" && c.user_id !== userId);
      let claimRequests: ClaimRequest[] = [];
      if (pendingClaims.length) {
        const { data: cprofs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", pendingClaims.map(c => c.user_id));
        const cn = Object.fromEntries((cprofs ?? []).map(p => [p.user_id, p.display_name]));
        claimRequests = pendingClaims.map(c => ({
          id: c.id,
          personId: c.person_id,
          userId: c.user_id,
          name: cn[c.user_id] || "Unnamed member",
        }));
      }
      const fbRows = (feedbackQ.data ?? []) as Row[];
      let fbNames: Record<string, string> = {};
      if (adminQ.data && fbRows.some(r => r.created_by !== userId)) {
        const { data: fprofs } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", Array.from(new Set(fbRows.map(r => r.created_by))));
        fbNames = Object.fromEntries((fprofs ?? []).map(p => [p.user_id, p.display_name]));
      }
      const feedback: FeedbackItem[] = fbRows.map(r => ({
        id: r.id,
        kind: r.kind,
        message: r.message,
        status: r.status,
        adminReply: r.admin_reply ?? undefined,
        createdAt: new Date(r.created_at).getTime(),
        mine: r.created_by === userId,
        authorName: r.created_by === userId ? "You" : fbNames[r.created_by] || "Member",
        communityName: (communitiesQ.data ?? []).find((c: Row) => c.id === r.community_id)?.name,
      }));
      const reunionsById: Record<string, Reunion> = {};
      (reunionsQ.data ?? []).forEach(r => (reunionsById[r.space_id] = r.data as Reunion));

      setData({
        loaded: true,
        isAdmin: Boolean(adminQ.data),
        people: (peopleQ.data ?? []).map(r => toPerson(r, r.photo_path ? avatarUrls[r.photo_path] : undefined, messengerBy[r.id])),
        communities: (communitiesQ.data ?? []).map(c => ({
          id: c.id,
          slug: c.slug,
          schoolName: c.name,
          status: (adminQ.data || myRows[c.id]?.status === "approved") ? "approved" : "pending",
          role: (adminQ.data || myRows[c.id]?.role === "owner") ? "owner" : "member",
          published: Boolean(c.published),
          category: c.category ?? "other",
          autoApprove: c.auto_approve ?? true,
          isMember: myRows[c.id]?.status === "approved",
        } as CommunityInfo)),
        communityRequests,
        myClaims,
        claimRequests,
        spaceMembers,
        feedback,
        renameRequests: ((renameQ.data ?? []) as Row[]).map(r => ({
          id: r.id,
          communityId: r.community_id,
          currentName: (communitiesQ.data ?? []).find((c: Row) => c.id === r.community_id)?.name ?? "",
          newName: r.new_name,
        })),
        spaces,
        memories: (memoriesQ.data ?? []).map(m => ({
          id: m.id,
          image: memoryUrls[m.photo_path] ?? "",
          note: m.note,
          title: m.title ?? undefined,
          year: m.year ?? undefined,
          spaceName: m.space_id ? spaceName[m.space_id] : undefined,
          spaceId: m.space_id ?? undefined,
          communityId: m.community_id ?? undefined,
          isPublic: m.is_public,
          createdAt: new Date(m.created_at).getTime(),
          status: m.status,
          createdBy: m.created_by,
        })),
        reunionsById,
        homecomingBy: Object.fromEntries(
          (homeQ.data ?? [])
            .filter(h => h.data && Object.keys(h.data).length)
            .map(h => [h.community_id, h.data as Reunion])
        ),
        memberships,
        requests,
      });
      setError("");
    } catch (e: any) {
      setError(friendlyError(e?.message ? e : "We couldn’t load your data. Please try again."));
      setData(d => ({ ...d, loaded: true }));
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Pick up new join requests and other changes when you come back to the tab
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(onVisible, 60000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [refresh]);

  /** Runs a write, shows any error as a toast, then reloads. */
  const run = useCallback(
    async (fn: () => Promise<void>, success?: string) => {
      try {
        await fn();
        if (success) toast.success(success);
        await refresh();
        return true;
      } catch (e: any) {
        toast.error(friendlyError(e));
        return false;
      }
    },
    [refresh]
  );

  const spaceById = useMemo(() => Object.fromEntries(data.spaces.map(s => [s.id, s])), [data.spaces]);
  const reunions = useMemo(() => {
    const byName: Record<string, Reunion> = {};
    Object.entries(data.reunionsById).forEach(([id, r]) => {
      if (spaceById[id]) byName[spaceById[id].name] = r;
    });
    return byName;
  }, [data.reunionsById, spaceById]);

  /**
   * Finds the faculty member in this community, or adds them quietly when they
   * aren't there yet. Returns the name to store.
   */
  const ensureFaculty = async (communityId: string, rawName: string): Promise<string | null> => {
    const name = rawName.trim().replace(/\s+/g, " ");
    if (!name) return null;
    const existing = data.people.find(
      p => p.batch === "Faculty" && p.communityId === communityId && sameName(p.name, name)
    );
    if (existing) return existing.name;
    const { error } = await supabase
      .from("people")
      .insert({ kind: "faculty", full_name: name, community_id: communityId });
    if (error) throw error;
    return name;
  };

  const actions = {
    refresh,
    addPerson: (person: Person, opts: { photo?: string; contact?: string; messenger?: string; communityId: string }) =>
      run(async () => {
        const faculty = person.batch === "Faculty";
        const space = faculty
          ? undefined
          : data.spaces.find(s => s.communityId === opts.communityId && s.year === String(person.year));
        if (!faculty && !space)
          throw new Error(`Create the Batch ${person.year} space first, then add the classmate to it.`);
        const photo_path = opts.photo ? await uploadDataUrl("batchmate-avatars", userId, opts.photo) : null;
        const mentorName = faculty ? person.mentor || null : await ensureFaculty(opts.communityId, person.mentor ?? "");
        const { data: row, error } = await supabase
          .from("people")
          .insert({
            kind: faculty ? "faculty" : "alumni",
            full_name: person.name,
            nickname: person.nickname || null,
            space_id: space?.id ?? null,
            community_id: opts.communityId,
            batch_year: person.year,
            section: person.section || null,
            adviser: mentorName,
            city: person.city || null,
            industry: person.industry || null,
            department: person.department || null,
            service: person.service || null,
            role_title: person.role || null,
            company: person.company || null,
            bio: person.bio || null,
            birth_year: person.birthYear ?? null,
            death_year: person.deathYear ?? null,
            photo_path,
            ...attendanceColumns(attendanceOf(person)),
          })
          .select("id")
          .single();
        if (error) throw error;
        if (opts.contact || opts.messenger) {
          const { error: ce } = await supabase
            .from("person_contacts")
            .insert({ person_id: row.id, email_or_social: opts.contact ?? null, messenger_url: opts.messenger ?? null });
          if (ce) throw ce;
        }
      }),
    addSpace: (name: string, year: number, communityId: string, photo?: string) =>
      run(async () => {
        const cover_path = photo ? await uploadDataUrl("batchmate-avatars", userId, photo) : null;
        const { error } = await supabase
          .from("spaces")
          .insert({ name: name.trim(), slug: slugify(name), grad_year: year, community_id: communityId, cover_path });
        if (error)
          throw error.code === "23505" ? new Error("A space with that name already exists.") : error;
        toast.success(`You’re now the admin of ${name.trim()}. You approve who joins and can nominate other admins from its Members tab.`, { duration: 9000 });
      }),
    requestCommunityRename: (communityId: string, name: string) =>
      run(async () => {
        const { data: status, error } = await supabase.rpc("request_community_rename", { p_community: communityId, p_name: name });
        if (error) throw error;
        toast.success(
          status === "approved"
            ? "Community renamed"
            : "Rename request sent. An admin will review it."
        );
      }),
    reviewRename: (requestId: string, approve: boolean) =>
      run(async () => {
        const { error } = await supabase.rpc("review_community_rename", { p_request: requestId, p_approve: approve });
        if (error) throw error;
      }, approve ? "Rename approved" : "Rename declined"),
    addCommunity: (name: string, slug: string, category: string) =>
      run(async () => {
        const { error } = await supabase
          .from("communities")
          .insert({ name: name.trim(), slug, category, created_by: userId });
        if (error)
          throw error.code === "23505" ? new Error("That community link is already in use.") : error;
        toast.success(`You’re now the owner of ${name.trim()}. You approve members and can publish it in the directory.`, { duration: 9000 });
      }),
    setSpacePhoto: (spaceId: string, photo: string) =>
      run(async () => {
        const cover_path = photo ? await uploadDataUrl("batchmate-avatars", userId, photo) : null;
        const { error } = await supabase.from("spaces").update({ cover_path }).eq("id", spaceId);
        if (error) throw error;
      }, "Space photo updated"),
    claimPerson: (personId: string) =>
      run(async () => {
        const { data: status, error } = await supabase.rpc("claim_person", { p_person: personId });
        if (error) throw error;
        toast.success(
          status === "approved"
            ? "Profile claimed. It's yours now."
            : "Claim sent. A reviewer will confirm it's you."
        );
      }),
    reviewClaim: (claimId: string, approve: boolean) =>
      run(async () => {
        const { error } = await supabase.rpc("review_person_claim", { p_claim: claimId, p_approve: approve });
        if (error) throw error;
      }, approve ? "Claim approved" : "Claim declined"),
    releaseClaim: (personId: string) =>
      run(async () => {
        const { error } = await supabase.rpc("release_claim", { p_person: personId });
        if (error) throw error;
      }, "Profile released"),
    updatePerson: (
      personId: string,
      e: {
        name: string; nickname: string; section: string; city: string; industry: string;
        role: string; company: string; bio: string; mentor: string; department: string;
        service: string; deathYear?: number | null; photo?: string; attendance?: Attendance;
      }
    ) =>
      run(async () => {
        const patch: Record<string, unknown> = {
          full_name: e.name,
          nickname: e.nickname || null,
          section: e.section || null,
          city: e.city || null,
          industry: e.industry || null,
          role_title: e.role || null,
          company: e.company || null,
          bio: e.bio || null,
          adviser: await (async () => {
            const cur = data.people.find(p => p.id === personId);
            if (!e.mentor.trim() || !cur?.communityId || cur.batch === "Faculty") return e.mentor || null;
            return ensureFaculty(cur.communityId, e.mentor);
          })(),
          department: e.department || null,
          service: e.service || null,
        };
        if (e.deathYear !== undefined) patch.death_year = e.deathYear;
        if (e.attendance) Object.assign(patch, attendanceColumns(e.attendance));
        if (e.photo !== undefined) {
          patch.photo_path = e.photo ? await uploadDataUrl("batchmate-avatars", userId, e.photo) : null;
        }
        const { error } = await supabase.from("people").update(patch).eq("id", personId);
        if (error) throw error;
      }, "Profile saved"),
    /** Removes my files, then my data and sign-in. Returns an error message or null. */
    deleteMyAccount: async (): Promise<string | null> => {
      const { data: paths, error: prepErr } = await supabase.rpc("prepare_account_deletion");
      if (prepErr) return prepErr.message;
      const files = (paths ?? []) as string[];
      if (files.length) {
        // each file lives in one of the two buckets; removing a missing one is harmless
        await supabase.storage.from("batchmate-memories").remove(files);
        await supabase.storage.from("batchmate-avatars").remove(files);
      }
      const { error } = await supabase.rpc("delete_my_account");
      if (error) return error.message;
      try { window.sessionStorage.setItem("batchmate:signing-out", "1"); } catch { /* ignore */ }
      await supabase.auth.signOut({ scope: "local" });
      return null;
    },
    sendFeedback: (kind: FeedbackItem["kind"], message: string, communityId?: string) =>
      run(async () => {
        const { data: row, error } = await supabase
          .from("feedback")
          .insert({ kind, message, community_id: communityId ?? null })
          .select("id")
          .single();
        if (error) throw error;
        // Email the admin. Best effort: a failure here never blocks the note.
        void supabase.functions.invoke("batchmate-notify-feedback", { body: { id: row.id } }).catch(() => {});
      }, "Sent. Thank you!"),
    updateFeedback: (id: string, status: FeedbackItem["status"], reply: string) =>
      run(async () => {
        const { error } = await supabase
          .from("feedback")
          .update({ status, admin_reply: reply.trim() || null })
          .eq("id", id);
        if (error) throw error;
      }),
    /** Makes my own profile in this community, claims it, and asks to join my batch's spaces. */
    createMyProfile: (
      input: { name: string; year: number; section: string; city: string; mentor?: string; photo?: string; joinSpaceIds: string[]; attendance?: Attendance },
      communityId: string
    ) =>
      run(async () => {
        const space = data.spaces.find(s => s.communityId === communityId && s.year === String(input.year));
        if (!space) throw new Error(`Create the Batch ${input.year} space first.`);
        const photo_path = input.photo ? await uploadDataUrl("batchmate-avatars", userId, input.photo) : null;
        const mentorName = await ensureFaculty(communityId, input.mentor ?? "");
        const { data: row, error } = await supabase
          .from("people")
          .insert({
            kind: "alumni",
            adviser: mentorName,
            full_name: input.name,
            nickname: input.name.split(" ")[0] || null,
            space_id: space.id,
            community_id: communityId,
            batch_year: input.year,
            section: input.section || null,
            city: input.city || null,
            photo_path,
            ...attendanceColumns(input.attendance ?? emptyAttendance()),
          })
          .select("id")
          .single();
        if (error) throw error;
        const { error: claimErr } = await supabase.rpc("claim_person", { p_person: row.id });
        if (claimErr) throw claimErr;
        const outcomes: string[] = [];
        for (const spaceId of input.joinSpaceIds) {
          const { data: st, error: joinErr } = await supabase.rpc("join_batch_space", { p_space: spaceId });
          if (joinErr) throw joinErr;
          outcomes.push(String(st));
        }
        toast.success(
          !outcomes.length
            ? "Your profile is ready."
            : outcomes.every(o => o === "approved")
              ? "Your profile is ready and you’re in your batch space."
              : outcomes.some(o => o === "approved")
                ? "Your profile is ready. You’re in some spaces; the others will review your request."
                : "Your profile is ready. Your batch space will review your request."
        );
      }),
    /** Takes a faculty or staff entry off the school's lists (kept in history, not shown). */
    removePerson: (personId: string, name: string) =>
      run(async () => {
        const { data: rows, error } = await supabase
          .from("people")
          .update({ deleted_at: new Date().toISOString() })
          .eq("id", personId)
          .select("id");
        if (error) throw error;
        if (!rows?.length) throw new Error("You don’t have permission to remove this entry.");
      }, `${name} was removed`),
    setSpaceRole: (spaceId: string, userId: string, role: "organizer" | "member") =>
      run(async () => {
        const { error } = await supabase.rpc("set_space_role", { p_space: spaceId, p_user: userId, p_role: role });
        if (error) throw error;
      }, role === "organizer" ? "New space admin added" : "Space admin removed"),
    setMessenger: (personId: string, url: string | null) =>
      run(async () => {
        const { error } = await supabase
          .from("person_contacts")
          .upsert({ person_id: personId, messenger_url: url }, { onConflict: "person_id" });
        if (error) throw error;
      }, url ? "Messenger link saved" : "Messenger link removed"),
    searchCommunities: async (q: string, category?: string): Promise<PublicCommunity[]> => {
      const { data: rows, error } = await supabase.rpc("public_communities", { p_q: q, p_category: category || null });
      if (error) return [];
      return (rows ?? []).map((r: Row) => ({ id: r.id, name: r.name, slug: r.slug, members: Number(r.members), category: r.category }));
    },
    setCommunityCategory: (communityId: string, category: string) =>
      run(async () => {
        const { error } = await supabase.from("communities").update({ category }).eq("id", communityId);
        if (error) throw error;
      }, "Category updated"),
    setCommunityAutoApprove: (communityId: string, autoApprove: boolean) =>
      run(async () => {
        const { error } = await supabase.from("communities").update({ auto_approve: autoApprove }).eq("id", communityId);
        if (error) throw error;
      }, autoApprove ? "People who open your link now join automatically" : "You now approve everyone yourself"),
    setCommunityPublished: (communityId: string, published: boolean) =>
      run(async () => {
        const { error } = await supabase.from("communities").update({ published }).eq("id", communityId);
        if (error) throw error;
      }, published ? "Community is now listed in the directory" : "Community is private again"),
    requestCommunityAccess: (slug: string) =>
      run(async () => {
        const { error } = await supabase.rpc("request_community_access", { p_slug: slug });
        if (error) throw error;
      }, "Request sent. The community owner will review it."),
    /** Opening a community link asks to join automatically. Quiet on failure. */
    autoRequestCommunityAccess: async (slug: string): Promise<"sent" | "missing" | "error"> => {
      const { data: res, error } = await supabase.rpc("request_community_access", { p_slug: slug, p_via_link: true });
      if (error) return /not found/i.test(error.message) ? "missing" : "error";
      const joined = (res as { name: string; status: string }).status === "approved";
      const name = (res as { name: string }).name;
      toast.success(joined ? `You’re in ${name}.` : `Request sent to join ${name}. The owner will review it.`);
      await refresh();
      return "sent";
    },
    reviewCommunityRequest: (req: CommunityRequest, approve: boolean) =>
      run(async () => {
        const q = approve
          ? supabase.from("community_members").update({ status: "approved" })
          : supabase.from("community_members").delete();
        const { error } = await q.eq("community_id", req.communityId).eq("user_id", req.userId);
        if (error) throw error;
      }),
    setPublished: (spaceId: string, published: boolean) =>
      run(async () => {
        const { error } = await supabase.from("spaces").update({ published }).eq("id", spaceId);
        if (error) throw error;
      }),
    requestJoin: (spaceId: string) =>
      run(async () => {
        const { data: st, error } = await supabase.rpc("join_batch_space", { p_space: spaceId });
        if (error) throw error;
        toast.success(
          st === "approved" ? "You’re in this space." : "Request sent. An organizer will review it."
        );
      }),
    setSpaceAutoJoin: (spaceId: string, autoJoin: boolean) =>
      run(async () => {
        const { error } = await supabase.from("spaces").update({ auto_join: autoJoin }).eq("id", spaceId);
        if (error) throw error;
      }, autoJoin ? "Members of this batch are let in automatically" : "New members now need your approval"),
    reviewRequest: (req: JoinRequest, approve: boolean) =>
      run(async () => {
        const q = approve
          ? supabase.from("space_members").update({ status: "approved" })
          : supabase.from("space_members").delete();
        const { error } = await q.eq("space_id", req.spaceId).eq("user_id", req.userId);
        if (error) throw error;
      }),
    saveReunion: (spaceId: string, next: Reunion | null) =>
      run(async () => {
        const space = data.spaces.find(s => s.id === spaceId);
        if (!space) throw new Error("Space not found");
        const { error } = next
          ? await supabase.from("reunions").upsert({ space_id: space.id, data: next, updated_at: new Date().toISOString() })
          : await supabase.from("reunions").delete().eq("space_id", space.id);
        if (error) throw error;
      }),
    saveHomecoming: (communityId: string, next: Reunion | null) =>
      run(async () => {
        const { error } = next
          ? await supabase.from("homecoming").upsert({ community_id: communityId, data: next, updated_at: new Date().toISOString() })
          : await supabase.from("homecoming").delete().eq("community_id", communityId);
        if (error) throw error;
      }),
    addMemory: (m: Memory, communityId: string) =>
      run(async () => {
        const space = m.spaceName ? data.spaces.find(s => s.communityId === communityId && s.name === m.spaceName) : undefined;
        const photo_path = await uploadDataUrl("batchmate-memories", userId, m.image);
        const { error } = await supabase.from("memories").insert({
          space_id: space?.id ?? null,
          community_id: communityId,
          photo_path,
          note: m.note,
          title: m.title ?? null,
          year: m.year ?? null,
          is_public: space ? m.isPublic : true,
        });
        if (error) throw error;
      }, m.spaceName && !m.isPublic ? "Photo added" : "Photo submitted. It appears publicly once approved."),
    setMemoryPublic: (id: string, isPublic: boolean) =>
      run(async () => {
        const { error } = await supabase.from("memories").update({ is_public: isPublic }).eq("id", id);
        if (error) throw error;
      }, isPublic ? "Submitted for approval" : "Photo is private again"),
    moderateMemory: (id: string, status: "approved" | "rejected") =>
      run(async () => {
        const { error } = await supabase.from("memories").update({ status }).eq("id", id);
        if (error) throw error;
      }),
    deleteMemory: (id: string) =>
      run(async () => {
        const { error } = await supabase.from("memories").delete().eq("id", id);
        if (error) throw error;
      }),
    reportMemory: (id: string, reason: string) =>
      run(async () => {
        const { error } = await supabase.from("memory_reports").insert({ memory_id: id, reason });
        if (error)
          throw error.code === "23505" ? new Error("You already reported this photo.") : error;
      }, "Thanks. An admin will review this photo."),
  };

  return {
    ...data,
    reunions,
    error,
    ...actions,
  };
}
