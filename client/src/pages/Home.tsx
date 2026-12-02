import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Filter,
  Globe2,
  Heart,
  Image as ImageIcon,
  LockKeyhole,
  Landmark,
  MapPin,
  BadgeCheck,
  MessageCircle,
  Network,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { normalizeMessenger, MESSENGER_HELP } from "@/lib/messenger";
import { BatchmateShell } from "@/components/BatchmateShell";
import { NameCombobox } from "@/components/NameCombobox";
import { PhotoField } from "@/components/PhotoField";
import { CATEGORIES, categoryLabel } from "@/data/communities";
import { ErrorBanner, FieldError, LoadingScreen, NoResults, OfflineBanner } from "@/components/UiStates";
import { buildMapPeople } from "@/lib/mapPeople";
import { SpaceAdmins } from "@/components/SpaceAdmins";
import { FacultyPicker } from "@/components/FacultyPicker";
import { sameName as isSameName , distinctByName, joinMeta, normalizeName } from "@/lib/names";
import { PendingBatchPrompt } from "@/components/PendingBatchPrompt";
import { SectionPicker } from "@/components/SectionPicker";
import { SectionOrgChart } from "@/components/SectionOrgChart";
import { AttendanceFields } from "@/components/AttendanceFields";
import { attendanceTag, emptyAttendance, studiedHere, type Attendance } from "@/lib/attendance";
import { CreateMyProfileModal } from "@/components/CreateMyProfileModal";
import type { AppNotification } from "@/components/NotificationBell";
import { DeleteAccountModal } from "@/components/DeleteAccountModal";
import { ListSearch } from "@/components/ListSearch";
import { FeedbackPage } from "@/components/FeedbackPage";
import { EditProfileModal } from "@/components/EditProfileModal";
import { CoverChange, CoverField } from "@/components/CoverField";
import {
  CommunityAction,
  CommunityDirectory,
  useCommunitySearch,
} from "@/components/CommunityDirectory";
import { ReunionPlanner } from "@/components/ReunionPlanner";
import {
  useBatchmateData,
  type CommunityInfo,
  type CommunityRequest,
  type PublicCommunity,
} from "@/hooks/useBatchmateData";
import type { AuthInfo } from "@/components/AuthGate";
import type { Reunion } from "@/data/reunion";
import HomecomingPage from "./Homecoming";
import GalleryPage from "./Gallery";
import { SpaceGallery } from "@/components/SpaceGallery";
import type { Memory } from "@/data/gallery";
import NetworkGraph from "@/components/NetworkGraph";
import { avatarFor, type Person, type Space } from "@/data/types";
import "./batchmate.css";

const pathToTitle: Record<
  string,
  { eyebrow: string; title: string; description: string }
> = {
  "/directory": {
    eyebrow: "THE PEOPLE WHO MADE US",
    title: "Find your people.",
    description:
      "Old friends, new collaborators, and the teachers who still pick up the phone.",
  },
  "/network": {
    eyebrow: "OUR STORY, CONNECTED",
    title: "A little closer, all together.",
    description:
      "See the people, places, and mentors that make this community more than a list.",
  },
  "/spaces": {
    eyebrow: "A HOME FOR EVERY CLASS",
    title: "Find your corner.",
    description:
      "Private circles for the batches, sections, and shared stories that bring us together.",
  },
  "/b/faculty": {
    eyebrow: "SUPPORT",
    title: "Faculty & staff",
    description:
      "The teachers, coaches and staff who supported our batches.",
  },
  "/memorials": {
    eyebrow: "ALWAYS PART OF THE STORY",
    title: "Remembering, together.",
    description:
      "A quiet place to honor the classmates and teachers who remain part of us.",
  },
  "/gallery": {
    eyebrow: "GALLERY",
    title: "Remember when?",
    description:
      "A growing collection of reunions, familiar faces, and moments we still talk about.",
  },
  "/homecoming": {
    eyebrow: "SAVE YOUR SEAT",
    title: "There’s no place like back.",
    description:
      "One more night in the school hall. One more story at the same old table.",
  },
};

type DataApi = ReturnType<typeof useBatchmateData>;

export default function Home({ auth }: { auth: AuthInfo }) {
  const [path, navigate] = useLocation();
  const data = useBatchmateData(auth.userId);
  const communities = data.communities;
  const globalPaths = [
    "/",
    "/setup",
    "/classmates",
    "/how-it-works",
    "/directory",
    "/network",
    "/spaces",
    "/b",
    "/memorials",
    "/gallery",
    "/homecoming",
    "/communities",
    "/feedback",
  ];
  const firstSegment = `/${path.split("/").filter(Boolean)[0] || ""}`;
  const hasCommunitySegment =
    !globalPaths.includes(firstSegment) && firstSegment !== "/";
  const activeSlug = hasCommunitySegment
    ? path.split("/").filter(Boolean)[0]
    : "";
  const foundCommunity = communities.find(item => item.slug === activeSlug);
  const community =
    foundCommunity?.status === "approved" ? foundCommunity : undefined;
  const isOwner = community?.role === "owner";
  const canAdmin = data.isAdmin || isOwner;
  const schoolName = community?.schoolName || "";
  const routePath = community
    ? `/${path.split("/").filter(Boolean).slice(1).join("/")}`
    : path;
  const communityNavigate = (destination: string) =>
    navigate(
      community && destination !== "/setup"
        ? `/${community.slug}${destination === "/" ? "" : destination}`
        : destination
    );
  const approvedCommunities = communities.filter(c => c.status === "approved");
  useEffect(() => {
    if (!data.loaded) return;
    if (community) {
      window.localStorage.setItem("batchmate-last-community", community.slug);
      return;
    }
    // Brand-new users with no community yet: send them to "Find your school"
    if (path === "/" && communities.length === 0) {
      navigate("/communities", { replace: true });
      return;
    }
    const redirectable = ["/", "/directory", "/network", "/spaces", "/memorials", "/gallery", "/homecoming", "/b"];
    if (hasCommunitySegment || !redirectable.includes(firstSegment)) return;
    if (!approvedCommunities.length) return;
    const last = window.localStorage.getItem("batchmate-last-community");
    const target = approvedCommunities.find(c => c.slug === last) ?? approvedCommunities[0];
    navigate(`/${target.slug}${path === "/" ? "" : path}`, { replace: true });
  }, [data.loaded, community?.slug, path, approvedCommunities.length, communities.length]);
  const [profile, setProfile] = useState<Person | null>(null);
  /** Opens a person's profile by id, from the maps. */
  const openPerson = (id: string) => {
    const p = data.people.find(x => x.id === id);
    if (p) setProfile(p);
  };
  const [editingProfile, setEditingProfile] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [createMineOpen, setCreateMineOpen] = useState(false);
  const promptedFor = useRef("");
  const autoTried = useRef(new Set<string>());
  const [missingSlug, setMissingSlug] = useState("");
  // Opening a school link while signed in sends the join request automatically
  useEffect(() => {
    if (!data.loaded || !hasCommunitySegment || !activeSlug || foundCommunity) return;
    if (autoTried.current.has(activeSlug)) return;
    autoTried.current.add(activeSlug);
    data.autoRequestCommunityAccess(activeSlug).then(result => {
      if (result === "missing") setMissingSlug(activeSlug);
    });
  }, [data.loaded, hasCommunitySegment, activeSlug, foundCommunity?.id]);
  const [createOpen, setCreateOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [facultyOpen, setFacultyOpen] = useState(false);
  const inCommunity = <T extends { communityId?: string }>(list: T[]) =>
    community ? list.filter(x => x.communityId === community.id) : list;
  const peopleData = useMemo(
    () => inCommunity(data.people),
    [data.people, community]
  );
  const memoriesData = useMemo(
    () => inCommunity(data.memories),
    [data.memories, community]
  );
  const needCommunity = async () => {
    toast.error("Open your school community first.");
    return false;
  };
  const facultyData = useMemo(
    () => peopleData.filter(person => person.batch === "Faculty"),
    [peopleData]
  );
  const spacesData = useMemo(
    () =>
      community
        ? data.spaces.filter(s => s.communityId === community.id)
        : data.spaces,
    [data.spaces, community]
  );
  const scopedData = useMemo(
    () => ({ ...data, isAdmin: canAdmin, spaces: spacesData, people: peopleData, memories: memoriesData }),
    [data, canAdmin, spacesData, peopleData, memoriesData]
  );
  useEffect(() => {
    const copied = () =>
      toast.success("Community link copied", {
        description: "Send it to someone who belongs here.",
      });
    window.addEventListener("batchmate:copied", copied);
    return () => window.removeEventListener("batchmate:copied", copied);
  }, []);
  const notifications: AppNotification[] = [];
  if (community) {
    if (isOwner) {
      data.communityRequests
        .filter(r => r.communityId === community.id)
        .forEach(r =>
          notifications.push({
            id: `join:${r.communityId}:${r.userId}`,
            kind: "join",
            title: `${r.name} wants to join`,
            detail: community.schoolName,
            to: "/",
          })
        );
    }
    data.claimRequests
      .filter(c => peopleData.some(p => p.id === c.personId))
      .forEach(c =>
        notifications.push({
          id: `claim:${c.id}`,
          kind: "claim",
          title: `${c.name} claims a profile`,
          detail: peopleData.find(p => p.id === c.personId)?.name,
          to: "/",
        })
      );
    data.requests
      .filter(r => spacesData.some(sp => sp.id === r.spaceId))
      .forEach(r => {
        const sp = spacesData.find(x => x.id === r.spaceId)!;
        notifications.push({
          id: `space:${r.spaceId}:${r.userId}`,
          kind: "space",
          title: `${r.name} asked to join ${sp.name}`,
          to: `/b/${sp.slug}`,
        });
      });
    if (canAdmin) {
      const toReview = memoriesData.filter(
        m => (!m.spaceName || m.isPublic) && m.status === "pending"
      ).length;
      if (toReview)
        notifications.push({
          id: "photos",
          kind: "photo",
          title: `${toReview} photo${toReview === 1 ? "" : "s"} to review`,
          detail: "Gallery → Memories",
          to: "/gallery",
        });
    }
  }
  if (data.isAdmin) {
    data.renameRequests.forEach(r =>
      notifications.push({
        id: `rename:${r.id}`,
        kind: "rename",
        title: `Rename request: ${r.currentName}`,
        detail: `to “${r.newName}”`,
        to: "/",
      })
    );
    data.feedback
      .filter(i => !i.mine && i.status === "new")
      .forEach(i =>
        notifications.push({
          id: `fb:${i.id}`,
          kind: "feedback",
          title: `New ${i.kind === "feature" ? "feature request" : i.kind === "bug" ? "bug report" : "note"} from ${i.authorName}`,
          detail: i.message.length > 70 ? `${i.message.slice(0, 70)}…` : i.message,
          to: "/feedback",
        })
      );
  }
  // replies to my own notes that I haven't opened yet
  let seenReplies: string[] = [];
  try {
    seenReplies = JSON.parse(window.localStorage.getItem("batchmate-seen-replies") || "[]");
  } catch {
    seenReplies = [];
  }
  data.feedback
    .filter(i => i.mine && i.adminReply && !seenReplies.includes(`${i.id}:${i.adminReply}`))
    .forEach(i =>
      notifications.push({
        id: `reply:${i.id}`,
        kind: "reply",
        title: "The admin replied to your note",
        detail: i.adminReply,
        to: "/feedback",
      })
    );
  const openNotification = (n: AppNotification) => {
    if (n.kind !== "reply") return;
    const fb = data.feedback.find(i => `reply:${i.id}` === n.id);
    if (!fb?.adminReply) return;
    try {
      window.localStorage.setItem(
        "batchmate-seen-replies",
        JSON.stringify([...seenReplies, `${fb.id}:${fb.adminReply}`].slice(-200))
      );
    } catch {
      /* ignore */
    }
    data.refresh();
  };

  // New members go straight to profile creation, so they land in their batch spaces
  // and not just the community. Asked once; the Overview banner stays as a reminder.
  useEffect(() => {
    if (!data.loaded || !community?.isMember) return;
    const key = `batchmate-profile-prompt:${community.id}:${auth.userId}`;
    if (promptedFor.current === key) return;
    promptedFor.current = key;
    // Asked on every visit (once per page load) until they have a profile.
    const hasProfile = data.people.some(
      p => p.claimedBy === auth.userId && p.communityId === community.id
    );
    if (hasProfile) return;
    // They already gave name, batch and section when signing up: build the profile
    // now, unless that would duplicate someone in the directory or the batch has no space yet.
    const su = auth.signup;
    const space = su ? spacesData.find(x => x.year === String(su.year)) : undefined;
    const duplicate = data.people.some(
      p => p.communityId === community.id && !p.claimedBy && isSameName(p.name, auth.name)
    );
    if (su && space && !duplicate) {
      void data
        .createMyProfile(
          {
            name: auth.name,
            year: su.year,
            section: su.section,
            city: "",
            mentor: "",
            attendance: su.attendance,
            joinSpaceIds: data.spaces
              .filter(x => x.communityId === community.id && x.year === String(su.year) && !data.memberships[x.id])
              .map(x => x.id),
          },
          community.id
        )
        .then(ok => {
          if (ok) communityNavigate(`/b/${space.slug}`);
          else setCreateMineOpen(true);
        });
      return;
    }
    setCreateMineOpen(true);
  }, [data.loaded, community?.id, community?.isMember]);

  // The map shows everyone in a space, including members who haven't made a directory profile yet
  const mapPeople = buildMapPeople(spacesData, data.spaceMembers, peopleData);

  if (!data.loaded) return <LoadingScreen onRetry={data.refresh} />;
  const content =
    path === "/" ? (
      <WorkflowHome navigate={navigate} />
    ) : path === "/setup" ? (
      <SetupCommunity
        mine={communities}
        search={data.searchCommunities}
        onOpen={slug => navigate(`/${slug}`)}
        onRequest={data.requestCommunityAccess}
        onSave={async (name, slug, category) => {
          if (communities.some(item => item.slug === slug)) {
            toast.error("That community link is already in use.");
            return;
          }
          const ok = await data.addCommunity(name, slug, category);
          if (!ok) return;
          toast.success("Alumni community created", {
            description: `Your community is at /${slug}. Next: create your first batch space.`,
            action: { label: "Create a batch space", onClick: () => navigate(`/${slug}/spaces`) },
          });
          navigate(`/${slug}`);
        }}
      />
    ) : routePath === "/feedback" ? (
      <FeedbackPage
        items={data.feedback}
        isAdmin={data.isAdmin}
        onSend={(kind, message) => data.sendFeedback(kind, message, community?.id)}
        onUpdate={data.updateFeedback}
        onBack={() => communityNavigate("/")}
      />
    ) : path === "/communities" ? (
      <CommunityDirectory
        mine={communities}
        search={data.searchCommunities}
        onOpen={slug => navigate(`/${slug}`)}
        onRequest={data.requestCommunityAccess}
        onSetup={() => navigate("/setup")}
      />
    ) : path === "/classmates" ? (
      <ClassmateWorkflow
        peopleData={peopleData}
        setProfile={setProfile}
        onAdd={() => setAddOpen(true)}
        directoryHref={community ? `/${community.slug}/directory` : "/directory"}
      />
    ) : path === "/how-it-works" ? (
      <HowItWorks navigate={navigate} />
    ) : !community && hasCommunitySegment ? (
      foundCommunity ? (
        <div className="guided-page">
          <span className="eyebrow">REQUEST SENT</span>
          <h1>Waiting for approval to join {foundCommunity.schoolName}.</h1>
          <p>
            The community owner will review your request. Once you’re approved,
            you’ll be asked to create your profile and pick your batch, so you
            land in your batch space and not just the community.
          </p>
          <PendingBatchPrompt
            slug={foundCommunity.slug}
            year={auth.signup?.year}
            section={auth.signup?.section}
          />
        </div>
      ) : (
        <div className="guided-page">
          <span className="eyebrow">
            {missingSlug === activeSlug ? "COMMUNITY NOT FOUND" : "SENDING YOUR REQUEST"}
          </span>
          <h1>
            {missingSlug === activeSlug
              ? "We couldn’t find that school community."
              : "Asking to join this school community…"}
          </h1>
          <p>
            {missingSlug === activeSlug
              ? "Check the link, or search the directory for your school. You can also set up a new community."
              : "One moment. The owner will review your request."}
          </p>
          <div className="dash-hero-actions">
            <button className="button-primary" onClick={() => navigate("/communities")}>
              Find your school or community <ArrowRight size={15} />
            </button>
            <button className="button-secondary" onClick={() => navigate("/setup")}>
              Set up an alumni community
            </button>
          </div>
        </div>
      )
    ) : routePath === "/" && community ? (
      <Dashboard
        navigate={communityNavigate}
        setProfile={setProfile}
        peopleData={peopleData}
        spacesData={spacesData}
        requests={
          isOwner
            ? data.communityRequests.filter(r => r.communityId === community.id)
            : []
        }
        onReview={data.reviewCommunityRequest}
        mapPeople={mapPeople}
        onCreateMine={() => setCreateMineOpen(true)}
        needsClaim={
          peopleData.some(p => p.batch !== "Faculty") &&
          !peopleData.some(p => p.claimedBy === auth.userId)
        }
        claims={data.claimRequests
          .filter(c => peopleData.some(p => p.id === c.personId))
          .map(c => ({
            id: c.id,
            name: c.name,
            personName: peopleData.find(p => p.id === c.personId)?.name ?? "a profile",
          }))}
        onReviewClaim={data.reviewClaim}
        renames={data.isAdmin ? data.renameRequests : []}
        onReviewRename={data.reviewRename}
        ownerTools={
          isOwner && community
            ? {
                published: community.published,
                category: community.category,
                autoApprove: community.autoApprove,
                toggleAutoApprove: () =>
                  data.setCommunityAutoApprove(community.id, !community.autoApprove),
                setCategory: (c: string) => data.setCommunityCategory(community.id, c),
                toggle: () =>
                  data.setCommunityPublished(community.id, !community.published),
              }
            : undefined
        }
      />
    ) : routePath === "/directory" ? (
      <Directory
        peopleData={peopleData}
        setProfile={setProfile}
        onAdd={() => setAddOpen(true)}
      />
    ) : routePath === "/network" ? (
      <NetworkPage spacesData={spacesData} peopleData={mapPeople} onOpenProfile={openPerson} />
    ) : routePath === "/spaces" ? (
      <Spaces
        spacesData={spacesData}
        navigate={communityNavigate}
        onCreate={() => setCreateOpen(true)}
      />
    ) : routePath === "/b/faculty" ? (
      <Faculty
        faculty={facultyData}
        setProfile={setProfile}
        onAdd={() => setFacultyOpen(true)}
      />
    ) : routePath === "/memorials" ? (
      <Memorials setProfile={setProfile} peopleData={peopleData} />
    ) : routePath === "/gallery" ? (
      <GalleryPage
        header={<PageHeader path="/gallery" />}
        me={auth.userId}
        isAdmin={canAdmin}
        peopleData={peopleData}
        memories={memoriesData}
        onAdd={m => (community ? data.addMemory(m, community.id) : needCommunity())}
        onDelete={data.deleteMemory}
        onModerate={data.moderateMemory}
        onReport={data.reportMemory}
        setProfile={setProfile}
      />
    ) : routePath === "/homecoming" ? (
      <HomecomingPage
        header={<PageHeader path="/homecoming" />}
        communityId={community?.id}
        canEdit={canAdmin}
        homecoming={community ? data.homecomingBy[community.id] ?? null : null}
        setHomecoming={next => (community ? data.saveHomecoming(community.id, next) : needCommunity())}
      />
    ) : routePath.startsWith("/b/") ? (
      <BatchSpacePage
        slug={routePath.slice(3)}
        data={scopedData}
        me={auth.userId}
        setProfile={setProfile}
        spacesHref={community ? `/${community.slug}/spaces` : "/spaces"}
      />
    ) : (
      <div className="guided-page">
        <span className="eyebrow">CHOOSE A WORKFLOW</span>
        <h1>Start from the community questions.</h1>
        <p>Use the home page to set up or explore an alumni community.</p>
        <button className="button-primary" onClick={() => navigate("/")}>
          Back to questions <ArrowRight size={15} />
        </button>
      </div>
    );
  if (path === "/") return <WorkflowHome navigate={navigate} />;
  return (
    <BatchmateShell
      path={routePath}
      navigate={navigate}
      schoolName={schoolName || "myBatchMate"}
      communitySlug={community?.slug}
      communities={communities}
      feedbackBadge={data.isAdmin ? data.feedback.filter(i => i.status === "new" && !i.mine).length : 0}
      schoolHint={
        isOwner
          ? data.renameRequests.some(r => r.communityId === community?.id)
            ? "Rename pending approval"
            : "Request a rename"
          : community
            ? "Your community"
            : undefined
      }
      onSchoolClick={
        community
          ? () => {
              if (!isOwner) return;
              const next = window.prompt(
                data.isAdmin
                  ? "New community name"
                  : "New community name (an admin must approve the change)",
                community.schoolName
              );
              if (next && next.trim().length >= 2 && next.trim() !== community.schoolName)
                data.requestCommunityRename(community.id, next);
            }
          : undefined
      }
      userName={auth.name}
      onSignOut={auth.signOut}
      onDeleteAccount={() => setDeleteOpen(true)}
      notifications={notifications}
      onOpenNotification={openNotification}
    >
      <OfflineBanner />
      <ErrorBanner message={data.error} onRetry={data.refresh} />
      {content}
      {profile && (
        <ProfileModal
          person={data.people.find(p => p.id === profile.id) ?? profile}
          canEdit={
            canAdmin ||
            (profile.claimedBy
              ? profile.claimedBy === auth.userId
              : profile.createdBy === auth.userId)
          }
          claim={{
            state: (() => {
              const live = data.people.find(p => p.id === profile.id) ?? profile;
              if (live.claimedBy === auth.userId) return "mine" as const;
              if (live.claimedBy) return "taken" as const;
              if (data.myClaims[live.id] === "pending") return "pending" as const;
              if (data.people.some(p => p.claimedBy === auth.userId && p.communityId === live.communityId))
                return "other" as const;
              return "none" as const;
            })(),
            onClaim: () => data.claimPerson(profile.id),
            onRelease: () => data.releaseClaim(profile.id),
          }}
          onEdit={() => setEditingProfile(true)}
          onSaveMessenger={url => data.setMessenger(profile.id, url)}
          onClose={() => setProfile(null)}
        />
      )}
      {createMineOpen && community && (
        <CreateMyProfileModal
          defaultName={auth.name}
          initialYear={auth.signup?.year}
          initialSection={auth.signup?.section}
          initialAttendance={auth.signup?.attendance}
          faculty={facultyData}
          peopleData={peopleData}
          spaces={spacesData}
          memberships={data.memberships}
          onPickExisting={person => {
            setCreateMineOpen(false);
            setProfile(person);
          }}
          onCreateSpace={year => data.addSpace(`Batch ${year}`, year, community.id)}
          onSubmit={async input => {
            const ok = await data.createMyProfile(input, community.id);
            if (ok) {
              const sp = spacesData.find(x => x.year === String(input.year));
              if (sp) communityNavigate(`/b/${sp.slug}`);
            }
            return ok;
          }}
          onClose={() => setCreateMineOpen(false)}
        />
      )}
      {deleteOpen && (
        <DeleteAccountModal
          onDelete={data.deleteMyAccount}
          onClose={() => setDeleteOpen(false)}
        />
      )}
      {profile && editingProfile && (
        <EditProfileModal
          person={data.people.find(p => p.id === profile.id) ?? profile}
          facultyList={facultyData}
          people={peopleData}
          canSetDeathYear={
            canAdmin ||
            Boolean(
              profile.spaceId &&
                data.memberships[profile.spaceId]?.role === "organizer" &&
                data.memberships[profile.spaceId]?.status === "approved"
            )
          }
          onSave={edits => data.updatePerson(profile.id, edits)}
          onRemove={
            profile.claimedBy === auth.userId
              ? undefined
              : async () => {
                  const ok = await data.removePerson(profile.id, profile.name);
                  if (ok) {
                    setEditingProfile(false);
                    setProfile(null);
                  }
                  return Boolean(ok);
                }
          }
          onClose={() => setEditingProfile(false)}
        />
      )}
      {createOpen && (
        <CreateSpaceModal
          existing={spacesData}
          onOpenExisting={slug => {
            setCreateOpen(false);
            communityNavigate(`/b/${slug}`);
          }}
          onClose={() => setCreateOpen(false)}
          onCreate={async (name, year, photo) => {
            if (!community) {
              toast.error("Open your school community first, then create the space there.");
              return false;
            }
            const ok = await data.addSpace(name, year, community.id, photo);
            if (ok) toast.success("Space created. You are its organizer.");
            return ok;
          }}
        />
      )}
      {addOpen && (
        <AddClassmateModal
          faculty={facultyData}
          peopleData={peopleData}
          onOpenExisting={person => {
            setAddOpen(false);
            setProfile(person);
          }}
          onClose={() => setAddOpen(false)}
          onCreate={async (person, opts) => {
            if (!community) return needCommunity();
            const ok = await data.addPerson(person, { ...opts, communityId: community.id });
            if (ok) toast.success("Classmate added");
            return ok;
          }}
        />
      )}
      {facultyOpen && (
        <AddFacultyModal
          faculty={facultyData}
          onOpenExisting={person => {
            setFacultyOpen(false);
            setProfile(person);
          }}
          onClose={() => setFacultyOpen(false)}
          onCreate={async (person, opts) => {
            if (!community) return needCommunity();
            const ok = await data.addPerson(person, { ...opts, communityId: community.id });
            if (ok) toast.success("Faculty profile added");
            return ok;
          }}
        />
      )}
    </BatchmateShell>
  );
}

function WorkflowHome({ navigate }: { navigate: (path: string) => void }) {
  const workflows = [
    {
      icon: Landmark,
      eyebrow: "START HERE",
      title: "Would you like to set up an alumni community?",
      text: "Name your school community and make this space yours.",
      action: "Set up community",
      path: "/setup",
    },
    {
      icon: Search,
      eyebrow: "ALREADY EXISTS?",
      title: "Looking for your school's community?",
      text: "Browse the communities that are listed and ask to join.",
      action: "Find a community",
      path: "/communities",
    },
    {
      icon: UsersRound,
      eyebrow: "PEOPLE & PROFILES",
      title: "Do you want to add or update a batchmate?",
      text: "Find an alumnus, add their details, or review an existing profile.",
      action: "Manage batchmates",
      path: "/classmates",
    },
    {
      icon: Network,
      eyebrow: "CONNECTIONS",
      title: "Would you like to explore the network map?",
      text: "See how alumni, batches, sections, and mentors connect.",
      action: "Explore the map",
      path: "/network",
    },
    {
      icon: CircleHelp,
      eyebrow: "A QUICK TOUR",
      title: "Would you like to see how it works?",
      text: "Understand privacy, batch spaces, and how Batchmate works.",
      action: "See how it works",
      path: "/how-it-works",
    },
  ];
  return (
    <div className="workflow-home">
      <a href="/" className="root-brand">
        <img
          src="/assets/batchmate-logo.png"
          alt="BatchMate"
        />
        <span><i>my</i>BatchMate</span>
      </a>
      <span className="eyebrow">YOUR ALUMNI COMMUNITY STARTS HERE</span>
      <h1>What would you like to do?</h1>
      <p className="workflow-home-intro">
        Choose a question to begin. Each school community has its own link.
      </p>
      <div className="workflow-card-list">
        {workflows.map(({ icon: Icon, eyebrow, title, text, action, path }) => (
          <button
            className="workflow-card"
            key={path}
            onClick={() => navigate(path)}
          >
            <span className="workflow-card-icon">
              <Icon size={21} />
            </span>
            <span className="workflow-card-copy">
              <small>{eyebrow}</small>
              <b>{title}</b>
              <span>{text}</span>
            </span>
            <span className="workflow-card-action">
              {action}
              <ArrowRight size={15} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SetupCommunity({
  onSave,
  mine,
  search,
  onOpen,
  onRequest,
}: {
  onSave: (name: string, slug: string, category: string) => void;
  mine: CommunityInfo[];
  search: (q: string, category?: string) => Promise<PublicCommunity[]>;
  onOpen: (slug: string) => void;
  onRequest: (slug: string) => void | Promise<unknown>;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [slugError, setSlugError] = useState("");
  const { results } = useCommunitySearch(name, search, 2);
  const exact = results.find(
    c => c.name.trim().toLowerCase() === name.trim().toLowerCase()
  );
  return (
    <div className="guided-page">
      <a className="setup-back" href="/">
        ← All questions
      </a>
      <span className="eyebrow">COMMUNITY SETUP · STEP 1</span>
      <h1>Set up your alumni community.</h1>
      <p>
        Start with the school name alumni will recognize. You can change it
        later.
      </p>
      <form
        className="guided-form"
        onSubmit={event => {
          event.preventDefault();
          const submittedName = String(
            new FormData(event.currentTarget).get("schoolName") || ""
          ).trim();
          const submittedSlug = String(
            new FormData(event.currentTarget).get("communitySlug") || ""
          )
            .trim()
            .toLowerCase();
          if (exact) return;
          if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(submittedSlug)) {
            setSlugError("Use lowercase letters, numbers and single dashes, like st-annes-academy.");
            return;
          }
          if (submittedSlug.length < 2) {
            setSlugError("The link needs at least 2 characters.");
            return;
          }
          setSlugError("");
          if (submittedName) onSave(submittedName, submittedSlug, category);
        }}
      >
        <label htmlFor="community-school-name">
          SCHOOL OR ALUMNI COMMUNITY NAME
        </label>
        <input
          id="community-school-name"
          name="schoolName"
          required
          maxLength={80}
          value={name}
          onChange={event => {
            const value = event.target.value;
            setName(value);
            setSlug(
              value
                .trim()
                .toLowerCase()
                .normalize("NFKD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
            );
          }}
          placeholder="e.g. St. Anne's Academy"
        />
        {results.length > 0 && (
          <div className="community-suggestions" role="status">
            <small>
              {exact
                ? "A community with this name already exists. Join it instead of creating a duplicate."
                : "Is your school one of these? Join it instead of creating a duplicate."}
            </small>
            <ul>
              {results.slice(0, 5).map(c => (
                <li key={c.id}>
                  <span>
                    <b>{c.name}</b> · {categoryLabel(c.category)} · {c.members} {c.members === 1 ? "member" : "members"}
                  </span>
                  <CommunityAction
                    community={c}
                    mine={mine.find(m => m.id === c.id)}
                    onOpen={onOpen}
                    onRequest={onRequest}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
        <label htmlFor="community-category">CATEGORY</label>
        <select
          id="community-category"
          name="category"
          required
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="" disabled>
            Choose a level…
          </option>
          {CATEGORIES.map(c => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <label htmlFor="community-slug">YOUR COMMUNITY URL SLUG</label>
        <div className="slug-input-wrap">
          <span>/</span>
          <input
            id="community-slug"
            name="communitySlug"
            aria-invalid={Boolean(slugError)}
            aria-describedby={slugError ? "slug-error" : undefined}
            required
            maxLength={50}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={slug}
            onChange={event =>
              setSlug(
                event.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-]/g, "")
                  .replace(/-{2,}/g, "-")
                  .replace(/^-|-$/g, "")
              )
            }
            placeholder="school-name"
          />
        </div>
        <FieldError id="slug-error" message={slugError} />
        <small>
          Your community will have its own address: /
          {slug || "your-school-name"}
        </small>
        <small>
          The link must be unique. Anyone who signs in can open it.
        </small>
        <button className="button-primary" type="submit" disabled={Boolean(exact)}>
          Create community <ArrowRight size={15} />
        </button>
      </form>
    </div>
  );
}

function ClassmateWorkflow({
  peopleData,
  setProfile,
  onAdd,
  directoryHref,
}: {
  peopleData: Person[];
  setProfile: (person: Person) => void;
  onAdd: () => void;
  directoryHref: string;
}) {
  return (
    <div className="guided-page classmate-workflow">
      <span className="eyebrow">BATCHMATE WORKFLOW</span>
      <h1>Add or update a batchmate.</h1>
      <p>
        Search the alumni list first. Open a profile to review it, or add
        someone new and get a duplicate suggestion when a similar name already
        exists.
      </p>
      <div className="classmate-workflow-actions">
        <button className="button-primary" onClick={onAdd}>
          <UsersRound size={16} /> Add a batchmate <ArrowRight size={15} />
        </button>
        <a className="button-secondary" href={directoryHref}>
          Browse the full directory <ArrowRight size={15} />
        </a>
      </div>
      <Directory
        peopleData={peopleData}
        setProfile={setProfile}
        onAdd={onAdd}
      />
    </div>
  );
}

function HowItWorks({ navigate }: { navigate: (path: string) => void }) {
  return (
    <div className="guided-page how-it-works">
      <span className="eyebrow">BATCHMATE · THE SHORT VERSION</span>
      <h1>A private-first way to find your people.</h1>
      <p>
        Start with a school community, build batch and section spaces, then
        explore the connections across years.
      </p>
      <ol className="how-steps">
        <li>
          <b>Name your community.</b>
          <span>
            Set the school name alumni know; update it any time through setup.
          </span>
        </li>
        <li>
          <b>Add classmates thoughtfully.</b>
          <span>
            Search first, review profiles, and use duplicate suggestions to link
            people rather than repeat them.
          </span>
        </li>
        <li>
          <b>Keep batch spaces private by default.</b>
          <span>
            An organizer can opt a space into the public network map. Private
            spaces stay off that map.
          </span>
        </li>
        <li>
          <b>Explore the relationships.</b>
          <span>
            The network map links people who share a batch or mentor; faculty and mentors
            can connect multiple batches.
          </span>
        </li>
      </ol>
      <div className="notice-boundary">
        <ShieldCheck size={17} />
        <span>
          <b>Please note:</b> you sign in with an email account. Profiles,
          batch spaces and photos are shared with your community; public
          photos are reviewed by an organizer or admin before they appear.
        </span>
      </div>
      <button className="button-primary" onClick={() => navigate("/")}>
        Back to the choices <ArrowRight size={15} />
      </button>
    </div>
  );
}

function Dashboard({
  navigate,
  setProfile,
  peopleData,
  spacesData,
  requests,
  onReview,
  ownerTools,
  needsClaim,
  onCreateMine,
  mapPeople,
  claims,
  onReviewClaim,
  renames,
  onReviewRename,
}: {
  navigate: (p: string) => void;
  setProfile: (p: Person) => void;
  peopleData: Person[];
  spacesData: Space[];
  requests: CommunityRequest[];
  onReview: (r: CommunityRequest, approve: boolean) => void | Promise<unknown>;
  ownerTools?: {
    published: boolean;
    category: string;
    autoApprove: boolean;
    toggleAutoApprove: () => void | Promise<unknown>;
    setCategory: (c: string) => void | Promise<unknown>;
    toggle: () => void | Promise<unknown>;
  };
  needsClaim: boolean;
  onCreateMine: () => void;
  mapPeople: Person[];
  claims: Array<{ id: string; name: string; personName: string }>;
  onReviewClaim: (id: string, approve: boolean) => void | Promise<unknown>;
  renames: Array<{ id: string; currentName: string; newName: string }>;
  onReviewRename: (id: string, approve: boolean) => void | Promise<unknown>;
}) {
  const alumni = peopleData.filter(p => p.batch !== "Faculty");
  const faculty = peopleData.length - alumni.length;
  const featured = alumni.slice(0, 3);
  const today = new Date()
    .toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
  return (
    <div className="dashboard-page">
      <div className="welcome-line">
        <span className="eyebrow">{today}</span>
      </div>
      <section className="dash-hero">
        <div>
          <span className="hero-chip">
            <Sparkles size={13} /> YOUR ALUMNI COMMUNITY
          </span>
          <h1>
            Find your <em>batchmates</em>, wherever they are.
          </h1>
          <p>
            {peopleData.length || spacesData.length
              ? "Here is where your community stands."
              : "Your community is empty so far. Start by creating a space or adding a classmate."}
          </p>
          <div className="dash-hero-actions">
            <button
              className="button-light"
              onClick={() => navigate("/spaces")}
            >
              <UsersRound size={16} /> Batch spaces
            </button>
            <button
              className="button-secondary"
              onClick={() => navigate("/directory")}
            >
              Browse the directory <ArrowRight size={15} />
            </button>
          </div>
        </div>
        <img
          className="dash-hero-logo"
          src="/assets/batchmate-logo.png"
          alt=""
        />
      </section>
      {needsClaim && (
        <div className="claim-banner">
          <BadgeCheck size={20} />
          <div>
            <b>Are you in the directory?</b>
            <br />
            <small>Find your profile and claim it so you can manage your own details and Messenger link.</small>
          </div>
          <button className="button-secondary" onClick={() => navigate("/directory")}>
            Find my profile
          </button>
          <button className="button-primary" onClick={onCreateMine}>
            Create my profile <ArrowRight size={14} />
          </button>
        </div>
      )}
      {renames.length > 0 && (
        <section className="home-panel community-requests">
          <span className="eyebrow">COMMUNITY RENAME REQUESTS</span>
          <ul className="join-request-list">
            {renames.map(r => (
              <li key={r.id}>
                <span>
                  <b>{r.currentName}</b> → <b>{r.newName}</b>
                </span>
                <span className="planner-actions">
                  <button className="button-primary" onClick={() => onReviewRename(r.id, true)}>
                    Approve
                  </button>
                  <button className="button-secondary" onClick={() => onReviewRename(r.id, false)}>
                    Decline
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {claims.length > 0 && (
        <section className="home-panel community-requests">
          <span className="eyebrow">PROFILE CLAIMS TO REVIEW</span>
          <ul className="join-request-list">
            {claims.map(c => (
              <li key={c.id}>
                <span>
                  <b>{c.name}</b> says they are <b>{c.personName}</b>
                </span>
                <span className="planner-actions">
                  <button className="button-primary" onClick={() => onReviewClaim(c.id, true)}>
                    Approve
                  </button>
                  <button className="button-secondary" onClick={() => onReviewClaim(c.id, false)}>
                    Decline
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {ownerTools && (
        <div className="community-publish">
          <div>
            <b>{ownerTools.published ? "Listed in the community directory" : "Private community"}</b>
            <br />
            <small>
              {ownerTools.published
                ? "Anyone signed in can find it by name and request to join. Only the name and member count are shown."
                : "Only people with your link can ask to join. List it so batchmates can find it by searching."}
            </small>
          </div>
          <select
            className="community-category-select"
            aria-label="Community category"
            value={ownerTools.category}
            onChange={e => ownerTools.setCategory(e.target.value)}
          >
            {CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            className={ownerTools.published ? "button-secondary" : "button-primary"}
            onClick={ownerTools.toggle}
          >
            {ownerTools.published ? "Make private" : "List in directory"}
          </button>
          <label className="space-autojoin community-autoapprove">
            <input
              type="checkbox"
              checked={ownerTools.autoApprove}
              onChange={ownerTools.toggleAutoApprove}
            />
            <span>
              <b>Let in anyone who opens your community link</b>
              <small>
                They join right away. Turn this off to approve each person yourself. People who
                ask from the directory always wait for your approval.
              </small>
            </span>
          </label>
        </div>
      )}
      {requests.length > 0 && (
        <section className="home-panel community-requests">
          <span className="eyebrow">PEOPLE WAITING TO JOIN</span>
          <ul className="join-request-list">
            {requests.map(r => (
              <li key={r.userId}>
                <b>{r.name}</b>
                <span className="planner-actions">
                  <button
                    className="button-primary"
                    onClick={() => onReview(r, true)}
                  >
                    Approve
                  </button>
                  <button
                    className="button-secondary"
                    onClick={() => onReview(r, false)}
                  >
                    Decline
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="stats-row">
        <Stat
          icon={<UsersRound size={17} />}
          value={String(alumni.length)}
          label="alumni in the directory"
          change=""
          onClick={() => navigate("/directory")}
        />
        <Stat
          icon={<Globe2 size={17} />}
          value={String(spacesData.length)}
          label="batch & section spaces"
          change={`${spacesData.filter(s => s.published).length} published`}
          onClick={() => navigate("/spaces")}
        />
        <Stat
          icon={<Heart size={17} />}
          value={String(faculty)}
          label="faculty & staff"
          change=""
          onClick={() => navigate("/b/faculty")}
        />
      </section>
      <div className="home-lower-grid">
        <section className="home-panel network-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">A COMMUNITY IN MOTION</span>
              <h2>Your circles, connected</h2>
            </div>
            <button className="icon-link" onClick={() => navigate("/network")}>
              Explore map <ArrowRight size={15} />
            </button>
          </div>
          <div className="map-preview">
            <NetworkGraph compact people={mapPeople} onOpenProfile={id => {
                const p = peopleData.find(x => x.id === id);
                if (p) setProfile(p);
              }}
            />
          </div>
        </section>
        <section className="home-panel people-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE DIRECTORY</span>
              <h2>Recently added</h2>
            </div>
            <button
              className="icon-link"
              onClick={() => navigate("/directory")}
            >
              See everyone <ArrowRight size={15} />
            </button>
          </div>
          {featured.length === 0 && (
            <div className="small-note">
              <span className="note-star">✳</span> No alumni yet. Add your
              first classmate from the directory.
            </div>
          )}
          {featured.map(person => (
            <button
              className="person-row"
              key={person.id}
              onClick={() => setProfile(person)}
            >
              <img className="person-avatar" src={person.image} alt="" />
              <span className="person-info">
                <b>{person.name}</b>
                <small>
                  {person.role} <i>·</i> {person.batch}
                </small>
                {person.city && (
                  <small className="person-city">
                    <MapPin size={12} />
                    {person.city}
                  </small>
                )}
              </span>
              <span className="person-row-arrow">
                <ArrowUpRight size={16} />
              </span>
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
  change,
  onClick,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  change: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      className={`stat-item `}
      onClick={onClick}
    >
      <span className="stat-icon">{icon}</span>
      <div>
        <b>{value}</b>
        <small>{label}</small>
        {change && <span>{change}</span>}
      </div>
      {onClick && <ArrowRight size={16} className="stat-arrow" />}
    </Tag>
  );
}

function PageHeader({
  path,
  action,
}: {
  path: string;
  action?: React.ReactNode;
}) {
  const info = pathToTitle[path] ?? pathToTitle["/directory"];
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{info.eyebrow}</span>
        <h1>{info.title}</h1>
        <p>{info.description}</p>
      </div>
      {action}
    </div>
  );
}

/** "1950–2020" when the birth year is known, otherwise "Year of Death 2020". */
const lifeSpan = (p: Person) =>
  p.deathYear ? (p.birthYear ? `${p.birthYear}–${p.deathYear}` : `Year of Death ${p.deathYear}`) : "";

function Directory({
  peopleData,
  setProfile,
  onAdd,
}: {
  peopleData: Person[];
  setProfile: (p: Person) => void;
  onAdd: () => void;
}) {
  const [query, setQuery] = useState("");
  const [batch, setBatch] = useState("All years");
  const [section, setSection] = useState("All sections/rooms");
  const [industry, setIndustry] = useState("All industries");
  const [location, setLocation] = useState("All locations");
  const [connection, setConnection] = useState("Everyone");
  const [activeFilters, setActiveFilters] = useState(false);
  const alumni = peopleData.filter(p => p.batch !== "Faculty");
  const filtered = useMemo(
    () =>
      alumni.filter(
        p =>
          (p.name + p.nickname + p.role + p.company + p.section + p.batch)
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (batch === "All years" || p.year.toString() === batch) &&
          (section === "All sections/rooms" || normalizeName(p.section) === normalizeName(section)) &&
          (industry === "All industries" || p.industry === industry) &&
          (location === "All locations" || normalizeName(p.city.split(",")[0]) === normalizeName(location)) &&
          (connection === "Everyone" ||
            (connection === "Studied here" ? studiedHere(p) : !studiedHere(p)))
      ),
    [alumni, query, batch, section, industry, location, connection]
  );
  const reset = () => {
    setQuery("");
    setBatch("All years");
    setSection("All sections/rooms");
    setIndustry("All industries");
    setLocation("All locations");
    setConnection("Everyone");
  };
  return (
    <div>
      <PageHeader
        path="/directory"
        action={
          <button className="button-primary" onClick={onAdd}>
            <Plus size={16} /> Add a classmate
          </button>
        }
      />
      <div className="directory-toolbar">
        <label className="directory-search">
          <Search size={17} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label="Search the directory"
            placeholder="Search by name, memory, or what they do..."
          />
        </label>
        <button
          className={`button-secondary filter-toggle ${activeFilters ? "filter-on" : ""}`}
          onClick={() => setActiveFilters(!activeFilters)}
          aria-expanded={activeFilters}
        >
          <Filter size={16} /> Filters <ChevronDown size={14} />
        </button>
        <div className="directory-view-count">
          {filtered.length} {filtered.length === 1 ? "person" : "people"} <span>·</span> across{" "}
          {new Set(filtered.map(p => p.year)).size}{" "}
          {new Set(filtered.map(p => p.year)).size === 1 ? "batch" : "batches"}
          {filtered.some(studiedHere) && (
            <>
              {" "}
              <span>·</span> {filtered.filter(studiedHere).length} studied here
            </>
          )}
        </div>
      </div>
      {activeFilters && (
        <div className="filter-row">
          <label>
            BATCH YEAR
            <select value={batch} onChange={e => setBatch(e.target.value)}>
              <option>All years</option>
              {Array.from(new Set(alumni.map(p => p.year)))
                .sort((a, b) => a - b)
                .map(y => (
                  <option key={y}>{y}</option>
                ))}
            </select>
          </label>
          <label>
            CONNECTION
            <select value={connection} onChange={e => setConnection(e.target.value)}>
              <option>Everyone</option>
              <option>Graduated</option>
              <option>Studied here</option>
            </select>
          </label>
          <label>
            SECTION / ROOM
            <select value={section} onChange={e => setSection(e.target.value)}>
              <option>All sections/rooms</option>
              {distinctByName(alumni.map(p => p.section))
                .map(value => (
                  <option key={value}>{value}</option>
                ))}
            </select>
          </label>
          <label>
            INDUSTRY
            <select
              value={industry}
              onChange={e => setIndustry(e.target.value)}
            >
              <option>All industries</option>
              {Array.from(new Set(alumni.map(p => p.industry)))
                .sort()
                .map(v => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          </label>
          <label>
            LOCATION
            <select
              value={location}
              onChange={e => setLocation(e.target.value)}
            >
              <option>All locations</option>
              {distinctByName(alumni.map(p => p.city.split(",")[0]))
                .map(v => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          </label>
          <button className="reset-filters" onClick={reset}>
            Clear filters
          </button>
        </div>
      )}
      {filtered.length ? (
        <div className="directory-grid">
          {filtered.map(person => (
            <button
              className={`directory-card ${person.memorial ? "is-memorial" : ""}`}
              key={person.id}
              onClick={() => setProfile(person)}
            >
              <img className="directory-avatar" src={person.image} alt="" />
              <div className="directory-card-main">
                <span className="profile-batch">
                  {joinMeta(person.batch, person.section)}
                </span>
                <h3>
                  {person.name}
                  {person.memorial && (
                    <span className="memorial-star" title="In memoriam" aria-label="In memoriam">
                      ✦
                    </span>
                  )}
                </h3>
                <p>
                  {person.role}
                  {person.company ? <span className="company-line"> · {person.company}</span> : null}
                </p>
                <div className="directory-card-meta">
                  <span>
                    <MapPin size={11} />
                    {person.city.split(",")[0] || "—"}
                  </span>
                  {person.mentor && (
                    <span className="mentor-line">
                      <b>✳</b> Mentored by {person.mentor}
                    </span>
                  )}
                  {attendanceTag(person) && <span className="studied-tag">{attendanceTag(person)}</span>}
                </div>
              </div>
              <ArrowUpRight className="directory-arrow" size={15} />
              {person.memorial && (
                <span className="directory-memorial-ribbon">
                  ✦ In memoriam{lifeSpan(person) ? ` · ${lifeSpan(person)}` : ""}
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">
            <Search size={24} />
          </div>
          <h3>
            {alumni.length
              ? "No classmates by that name yet."
              : "No alumni added yet."}
          </h3>
          <p>
            {alumni.length
              ? "Try a different search, or clear the filters to browse the whole community."
              : "Add your first classmate to start building the directory."}
          </p>
          {alumni.length ? (
            <button className="button-secondary" onClick={reset}>
              Clear search & filters
            </button>
          ) : (
            <button className="button-primary" onClick={onAdd}>
              <Plus size={16} /> Add a classmate
            </button>
          )}
        </div>
      )}
      <div className="privacy-note">
        <LockKeyhole size={15} />
        <span>
          Some details are only shared inside a batch space. Personal contact
          info always stays private to members.
        </span>
        <button title="Privacy information">
          <CircleHelp size={15} />
        </button>
      </div>
    </div>
  );
}

function NetworkPage({
  spacesData,
  peopleData,
  onOpenProfile,
}: {
  spacesData: Space[];
  peopleData: Person[];
  onOpenProfile: (personId: string) => void;
}) {
  const [view, setView] = useState("Members");
  return (
    <div>
      <PageHeader
        path="/network"
        action={
          <span className="publish-pill">
            <span /> PUBLIC MAP <i>·</i> OPT-IN SPACES ONLY
          </span>
        }
      />
      <div className="network-view-switch">
        {["Members", "Batches & sections"].map(label => (
          <button
            key={label}
            className={view === label ? "selected" : ""}
            onClick={() => setView(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="network-summary">
        <div>
          <b>{peopleData.filter(p => p.batch !== "Faculty").length}</b>
          <small>
            people on this map, across {new Set(peopleData.map(p => p.batch)).size} circles
          </small>
        </div>
        <i />
        <div>
          <b>{peopleData.filter(p => p.batch === "Faculty").length}</b>
          <small>faculty & staff linked</small>
        </div>
        <span className="network-summary-note">
          <ShieldCheck size={15} /> Private batches stay off the public map.
        </span>
      </div>
      <section className="large-network-card">
        {view === "Members" ? (
          <>
            <NetworkGraph people={peopleData} onOpenProfile={onOpenProfile} />
            <div className="network-caption">
              <span>
                <span className="caption-dot" /> Each line is a shared batch,
                mentor, or section link.
              </span>
              <button
                className="text-link"
                onClick={() =>
                  toast("Lines connect people who share a batch.")
                }
              >
                How this map works <ArrowRight size={14} />
              </button>
            </div>
          </>
        ) : (
          <BatchOverviewGraph spacesData={spacesData} />
        )}
      </section>
    </div>
  );
}

function BatchOverviewGraph({
  spacesData,
}: {
  spacesData: Array<Space>;
}) {
  const publicSpaces = spacesData.filter(space => space.published);
  const positions = [
    { x: 24, y: 38 },
    { x: 76, y: 38 },
    { x: 50, y: 78 },
  ];
  return (
    <div className="overview-map-canvas">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {publicSpaces.map((space, index) => (
          <line
            key={space.name}
            x1={positions[index % positions.length].x}
            y1={positions[index % positions.length].y}
            x2="50"
            y2="56"
          />
        ))}
      </svg>
      {publicSpaces.map((space, index) => (
        <a
          className="overview-space-node"
          key={space.name}
          style={{
            left: `${positions[index % positions.length].x}%`,
            top: `${positions[index % positions.length].y}%`,
          }}
          href={`/b/${space.slug}`}
        >
          <span className="overview-node-seal">
            <UsersRound size={18} />
          </span>
          <b>{space.name}</b>
          <small>{space.members} members · opted in</small>
        </a>
      ))}
      <div className="overview-map-caption">
        <ShieldCheck size={14} /> Only spaces explicitly published by an organizer
        appear here. Private circles stay hidden.
      </div>
      {!publicSpaces.length && (
        <div className="overview-map-empty">
          No spaces have opted into the public map yet.
        </div>
      )}
    </div>
  );
}

function Spaces({
  spacesData,
  navigate,
  onCreate,
}: {
  spacesData: Array<Space>;
  navigate: (path: string) => void;
  onCreate: () => void;
}) {
  const [view, setView] = useState("All spaces");
  const [spaceQuery, setSpaceQuery] = useState("");
  const available = (
    view === "All spaces"
      ? spacesData
      : spacesData.filter(s => s.name.startsWith("Batch"))
  ).filter(s =>
    `${s.name} ${s.year}`.toLowerCase().includes(spaceQuery.trim().toLowerCase())
  );
  return (
    <div>
      <PageHeader
        path="/spaces"
        action={
          <button className="button-primary" onClick={onCreate}>
            <Plus size={16} /> Create a space
          </button>
        }
      />
      <div className="privacy-banner">
        <span className="privacy-banner-icon">
          <LockKeyhole size={18} />
        </span>
        <div>
          <b>Every circle is private until you say otherwise.</b>
          <p>
            Your batch space is yours. Publishing to the alumni map is always an
            organizer’s choice.
          </p>
        </div>
        <span className="privacy-pill">
          <ShieldCheck size={14} /> PRIVATE BY DEFAULT
        </span>
      </div>
      <div className="spaces-toolbar">
        <div className="segmented-control">
          {["All spaces", "Graduating batches"].map(label => (
            <button
              key={label}
              className={view === label ? "selected" : ""}
              onClick={() => setView(label)}
            >
              {label}
            </button>
          ))}
        </div>
        <span>
          {available.length} spaces
        </span>
      </div>
      <ListSearch
        value={spaceQuery}
        onChange={setSpaceQuery}
        placeholder="Search batch spaces by name or year…"
      />
      {!available.length && spaceQuery.trim() && (
        <NoResults query={spaceQuery} noun="batch spaces" onClear={() => setSpaceQuery("")}>
          <button className="button-primary" onClick={onCreate}>
            <Plus size={16} /> Create “{spaceQuery.trim()}”
          </button>
        </NoResults>
      )}
      {!available.length && !spaceQuery.trim() && (
        <div className="empty-state">
          <div className="empty-icon">
            <UsersRound size={22} />
          </div>
          <h3>No spaces yet.</h3>
          <p>Start the first batch or section space for your community.</p>
          <button className="button-primary" onClick={onCreate}>
            <Plus size={16} /> Start a new circle
          </button>
        </div>
      )}
      <div className="spaces-grid">
        {available.map(space => (
          <article
            className="space-card space-card-link"
            key={space.id}
            onClick={() => navigate(`/b/${space.slug}`)}
          >
            <div className="space-image">
              {space.image && <img src={space.image} alt="Alumni gathering" />}
              <span className="space-private">
                <LockKeyhole size={12} /> PRIVATE
              </span>
              {space.tag && <span className="space-tag">{space.tag}</span>}
            </div>
            <div className="space-card-body">
              <span className="space-year">
                CLASS OF {space.year}
              </span>
              <h3>{space.name}</h3>
              <p>{space.detail}</p>
              <div className="space-card-footer">
                <span>
                  <UsersRound size={14} />
                  {space.members} members
                </span>
                <button
                  onClick={e => {
                    e.stopPropagation();
                    navigate(`/b/${space.slug}`);
                  }}
                >
                  Enter space <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="space-note">
        <span>✳</span>
        <div>
          <b>Not seeing your section?</b>
          <p>
            Any batch representative can start a space with a name, graduation
            and year.
          </p>
        </div>
        <button onClick={onCreate}>
          Start a new circle <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

function Faculty({
  faculty,
  setProfile,
  onAdd,
}: {
  faculty: Person[];
  setProfile: (p: Person) => void;
  onAdd: () => void;
}) {
  const [facultyQuery, setFacultyQuery] = useState("");
  const shownFaculty = faculty.filter(p =>
    `${p.name} ${p.nickname} ${p.department ?? ""} ${p.role}`
      .toLowerCase()
      .includes(facultyQuery.trim().toLowerCase())
  );
  return (
    <div>
      <PageHeader
        path="/b/faculty"
        action={
          <div className="faculty-header-actions">
            <button className="button-primary" onClick={onAdd}>
              <Plus size={16} /> Add a faculty
            </button>
            <button
              className="button-secondary"
              onClick={() =>
                toast("Faculty entries are shared with your community.")
              }
            >
              About this space <CircleHelp size={15} />
            </button>
          </div>
        }
      />
      <section className="faculty-feature">
        <div className="faculty-feature-overlay" />
        <div className="faculty-feature-text">
          <span className="hero-chip">A SCHOOL FULL OF THANK-YOUS</span>
          <h2>
            They taught us
            <br />
            more than lessons.
          </h2>
          <p>A place for the people who showed up, year after year.</p>
          <button
            className="button-light"
            onClick={() =>
              document
                .getElementById("faculty-list")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Meet our faculty <ArrowRight size={15} />
          </button>
        </div>
        <span className="faculty-feature-label">FACULTY & STAFF</span>
      </section>
      <div className="faculty-section-header" id="faculty-list">
        <div>
          <h2>Teachers, coaches & staff</h2>
        </div>
        <span className="faculty-count">
          <UsersRound size={15} /> {faculty.length} profiles <i>·</i>{" "}
          {(() => {
            const n = new Set(faculty.map(person => person.department).filter(Boolean)).size;
            return `${n} ${n === 1 ? "department" : "departments"}`;
          })()}
        </span>
      </div>
      {!faculty.length && (
        <div className="empty-state">
          <h3>No faculty or staff added yet.</h3>
          <button className="button-primary" onClick={onAdd}>
            <Plus size={16} /> Add a faculty
          </button>
        </div>
      )}
      {faculty.length > 0 && (
        <ListSearch
          value={facultyQuery}
          onChange={setFacultyQuery}
          placeholder="Search faculty and staff by name or department…"
        />
      )}
      {faculty.length > 0 && !shownFaculty.length && (
        <NoResults query={facultyQuery} noun="faculty or staff" onClear={() => setFacultyQuery("")}>
          <button className="button-primary" onClick={onAdd}>
            <Plus size={16} /> Add a faculty
          </button>
        </NoResults>
      )}
      <div className="faculty-grid">
        {shownFaculty.map(person => (
          <div key={person.id} className="faculty-card-wrap">
            <button
              className={`faculty-card ${person.memorial ? "is-memorial" : ""}`}
              onClick={() => setProfile(person)}
            >
              <img src={person.image} alt="" />
              <div className="faculty-card-info">
                <span className="faculty-service">
                  {person.service} <i>·</i> {person.department}
                </span>
                <h3>
                  {person.name}
                  {person.memorial && <span className="memorial-star" aria-label="In memoriam">✦</span>}
                </h3>
                <p>{person.role}</p>
                {person.memorial && person.deathYear && (
                  <span className="faculty-death-year">✦ In memoriam · Year of Death {person.deathYear}</span>
                )}
              </div>
              <ArrowUpRight className="faculty-arrow" size={18} />
            </button>
          </div>
        ))}
      </div>
      <div className="tribute-strip">
        <span className="tribute-icon">✳</span>
        <div>
          <b>A note for the teachers who made a difference?</b>
          <p>Share a memory on the appreciation and retirement wall.</p>
        </div>
        <button
          className="text-link"
          onClick={() =>
            toast.success("Your note is ready to write", {
              description:
                "Tribute submissions are part of the full community version.",
            })
          }
        >
          Leave a tribute <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
function NetworkIcon() {
  return <span className="mini-network">◎</span>;
}

function Memorials({
  setProfile,
  peopleData,
}: {
  setProfile: (p: Person) => void;
  peopleData: Person[];
}) {
  const [memorialQuery, setMemorialQuery] = useState("");
  const allDeparted = peopleData.filter(p => p.memorial);
  const departed = allDeparted.filter(p =>
    `${p.name} ${p.nickname} ${p.batch}`.toLowerCase().includes(memorialQuery.trim().toLowerCase())
  );
  return (
    <div className="memorial-page">
      <PageHeader
        path="/memorials"
        action={
          <span className="memorial-count">
            <Heart size={15} /> {allDeparted.length} lives remembered
          </span>
        }
      />
      {allDeparted.length > 0 && (
        <ListSearch
          value={memorialQuery}
          onChange={setMemorialQuery}
          placeholder="Search by name or batch…"
        />
      )}
      {!departed.length && allDeparted.length > 0 && (
        <NoResults query={memorialQuery} noun="memorial entries" onClear={() => setMemorialQuery("")} />
      )}
      {!allDeparted.length && (
        <div className="empty-state">
          <h3>No memorial entries yet.</h3>
          <p>
            Adding a Year of Death to a profile places them here automatically.
          </p>
        </div>
      )}
      <div className="memorial-cards">
        {departed.map(person => (
          <article className="memorial-card" key={person.id}>
            <button
              className="memorial-photo-button"
              onClick={() => setProfile(person)}
            >
              <img src={person.image} alt={person.name} />
              <span className="memorial-badge">
                <Heart size={13} /> IN MEMORIAM
              </span>
            </button>
            <div className="memorial-card-text">
              <span className="eyebrow">
                {joinMeta(person.batch, person.section)}
              </span>
              <h3>
                <span className="memorial-star" aria-hidden="true">✦</span> {person.name}
              </h3>
              <span className="memorial-years">
                {joinMeta(lifeSpan(person), person.batch === "Faculty" ? "" : `Batch ${person.year}`, person.role)}
              </span>
              {person.bio.trim() && <p>“{person.bio}”</p>}
              <div className="memorial-actions">
                <button onClick={() => setProfile(person)}>
                  Read their story <ArrowRight size={14} />
                </button>
                <button
                  title="Light a candle"
                  onClick={() =>
                    toast.success("A candle for " + person.nickname, {
                      description:
                        "Thank you for remembering.",
                    })
                  }
                >
                  ✧ Leave a light
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="memorial-map-note">
        <Heart size={15} />
        <span>
          The people we remember remain part of every batch’s story and network.
        </span>
        <button onClick={() => window.location.assign("/network")}>
          See the network <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

function ProfileModal({
  person,
  canEdit,
  claim,
  onEdit,
  onSaveMessenger,
  onClose,
}: {
  person: Person;
  canEdit: boolean;
  claim: {
    state: "none" | "pending" | "mine" | "taken" | "other";
    onClaim: () => void | Promise<unknown>;
    onRelease: () => void | Promise<unknown>;
  };
  onEdit: () => void;
  onSaveMessenger: (url: string | null) => void | Promise<unknown>;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [msgError, setMsgError] = useState("");
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${person.name} profile`}
      >
        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Close profile"
        >
          <X size={18} />
        </button>
        <div className="profile-modal-cover">
          <span className="profile-modal-seal">✳</span>
        </div>
        <div className="profile-modal-main">
          <img
            className="profile-modal-avatar"
            src={person.image}
            alt={person.name}
          />
          <div className="profile-modal-name">
            <span className="profile-batch">
              {person.batch}
              {person.section ? ` · ${person.section}` : ""}
            </span>
            <h2>
              {person.name}
              {person.memorial && (
                <span className="memorial-inline">
                  <Heart size={12} /> In Memoriam
                </span>
              )}
            </h2>
            <p>
              {person.role} {person.company && `at ${person.company}`}
            </p>
          </div>
          <p className="profile-modal-bio">{person.bio}</p>
          <div className="profile-facts">
            <span>
              <MapPin size={14} />
              {person.city}
            </span>
            <span>
              <Globe2 size={14} />
              {person.industry}
            </span>
            {person.mentor && (
              <span>
                <Sparkles size={14} />
                Mentored by {person.mentor}
              </span>
            )}
            {attendanceTag(person, canEdit) && (
              <span className="studied-tag">
                {attendanceTag(person, canEdit)}
                {person.attendanceHidden ? " (only you see this)" : ""}
              </span>
            )}
            {person.attendance === "studied" && person.wentOnTo && (!person.attendanceHidden || canEdit) && (
              <span>Went on to: {person.wentOnTo}</span>
            )}
          </div>
          {canEdit && (
            <button className="button-secondary messenger-edit" onClick={onEdit}>
              Edit profile
            </button>
          )}
          {!person.memorial && claim.state === "none" && (
            <button className="button-light claim-btn" onClick={claim.onClaim}>
              <BadgeCheck size={16} /> This is me — claim profile
            </button>
          )}
          {claim.state === "pending" && (
            <span className="claim-note">Claim sent · waiting for review</span>
          )}
          {claim.state === "taken" && (
            <span className="claim-note">Claimed by a member</span>
          )}
          {claim.state === "mine" && (
            <span className="claim-note claim-mine">
              <BadgeCheck size={14} /> This is your profile
              <button
                className="claim-release"
                onClick={() =>
                  window.confirm("Release this profile? Someone else could claim it.") &&
                  claim.onRelease()
                }
              >
                Release
              </button>
            </span>
          )}
          {person.messenger && (
            <a
              className="button-primary messenger-btn"
              href={person.messenger}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> Message on Messenger
            </a>
          )}
          {canEdit && !editing && (
            <button
              className="button-secondary messenger-edit"
              onClick={() => {
                setDraft(person.messenger ?? "");
                setEditing(true);
              }}
            >
              {person.messenger ? "Change Messenger link" : "Add Messenger link"}
            </button>
          )}
          {canEdit && editing && (
            <form
              className="messenger-form"
              onSubmit={async e => {
                e.preventDefault();
                const url = normalizeMessenger(draft);
                if (url === null) {
                  setMsgError("That doesn’t look like a Facebook or Messenger link. Try facebook.com/yourname or m.me/yourname.");
                  return;
                }
                setMsgError("");
                await onSaveMessenger(url || null);
                setEditing(false);
              }}
            >
              <label>
                MESSENGER OR FACEBOOK LINK (OPT-IN)
                <input
                  value={draft}
                  aria-invalid={Boolean(msgError)}
                  aria-describedby={msgError ? "messenger-error" : undefined}
                  onChange={e => {
                    setDraft(e.target.value);
                    setMsgError("");
                  }}
                  placeholder="facebook.com/yourname or m.me/yourname"
                  autoFocus
                />
              </label>
              <FieldError id="messenger-error" message={msgError} />
              <small>{MESSENGER_HELP} Leave it empty to remove it.</small>
              <div className="planner-actions">
                <button type="submit" className="button-primary">Save</button>
                <button type="button" className="button-secondary" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
          <div className="private-contact">
            <LockKeyhole size={13} /> Contact details are only visible to
            members in this person's batch space.
          </div>
        </div>
      </section>
    </div>
  );
}

function CreateSpaceModal({
  existing,
  onOpenExisting,
  onClose,
  onCreate,
}: {
  existing: Space[];
  onOpenExisting: (slug: string) => void;
  onClose: () => void;
  onCreate: (name: string, year: number, photo: string) => Promise<boolean>;
}) {
  const [cover, setCover] = useState("");
  const [spaceName, setSpaceName] = useState("");
  const similar = spaceName.trim()
    ? existing
        .filter(s => s.name.toLowerCase().includes(spaceName.trim().toLowerCase()) ||
          spaceName.trim().toLowerCase().includes(s.name.toLowerCase()))
        .slice(0, 4)
    : [];
  const sameName = existing.some(
    s => s.name.trim().toLowerCase() === spaceName.trim().toLowerCase()
  );
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section
        className="create-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-space-heading"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        {done ? (
          <div className="space-success">
            <span>
              <Check size={24} />
            </span>
            <span className="eyebrow">YOUR CIRCLE STARTS HERE</span>
            <h2>Space created.</h2>
            <p>
              You are its organizer. People request to join and you approve them.
            </p>
            <button className="button-primary" onClick={onClose}>
              Back to spaces <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <>
            <span className="eyebrow">MAKE A LITTLE ROOM FOR EVERYONE</span>
            <h2 id="create-space-heading">Start a new circle.</h2>
            <p>
              Give your batch or section a name and year. It
              starts private; people request to join and you approve them.
            </p>
            <form
              onSubmit={async e => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                setBusy(true);
                const ok = await onCreate(
                  String(form.get("spaceName")).trim(),
                  Number(form.get("graduationYear")),
                  cover
                );
                setBusy(false);
                if (ok) setDone(true);
              }}
            >
              <label>
                SPACE NAME
                <input
                  required
                  name="spaceName"
                  value={spaceName}
                  autoComplete="off"
                  onChange={e => setSpaceName(e.target.value)}
                  placeholder="e.g. Batch 2026 or Debate Society"
                />
              </label>
              {similar.length > 0 && (
                <div className="community-suggestions" role="status">
                  <small>
                    {sameName
                      ? "A space with this name already exists. Open it instead of creating a duplicate."
                      : "Similar spaces already exist. Is it one of these?"}
                  </small>
                  <ul>
                    {similar.map(s => (
                      <li key={s.id}>
                        <span>
                          <b>{s.name}</b> · Class of {s.year}
                        </span>
                        <button
                          type="button"
                          className="button-secondary"
                          onClick={() => onOpenExisting(s.slug)}
                        >
                          Open
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="create-form-row">
                <label>
                  GRADUATION YEAR
                  <input
                    type="number"
                    min="1900"
                    max="2100"
                    required
                    name="graduationYear"
                    placeholder="e.g. 2026"
                  />
                </label>
              </div>
              <CoverField value={cover} onChange={setCover} />
              <div className="modal-privacy">
                <LockKeyhole size={15} />
                <span>
                  Private by default. You approve who joins.
                </span>
              </div>
              <button type="submit" className="button-primary create-submit" disabled={sameName}>
                {busy ? "Creating…" : "Create private space"} <ArrowRight size={15} />
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

function BatchSpacePage({
  slug,
  data,
  me,
  setProfile,
  spacesHref,
}: {
  slug: string;
  data: DataApi;
  me: string;
  setProfile: (person: Person) => void;
  spacesHref: string;
}) {
  const { people: peopleData, spaces: spacesData, memories } = data;
  const space = spacesData.find(item => item.slug === slug);
  const [spaceTab, setSpaceTab] = useState<"Members" | "Map" | "Gallery" | "Reunion planning">(
    "Members"
  );
  const mship = space ? data.memberships[space.id] : undefined;
  const isOrganizer = mship?.role === "organizer" && mship.status === "approved";
  const canModerate = isOrganizer || data.isAdmin;
  const canEnter = data.isAdmin || mship?.status === "approved";
  const members = peopleData.filter(
    person => space && person.spaceId === space.id
  );
  const sections = Array.from(new Set(members.map(person => person.section)));
  const requests = data.requests.filter(r => space && r.spaceId === space.id);

  if (!space) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <UsersRound size={22} />
        </div>
        <h3>We couldn't find that circle.</h3>
        <p>Try the spaces directory to find a batch or section.</p>
        <a className="button-secondary" href={spacesHref}>
          Browse batch spaces
        </a>
      </div>
    );
  }

  return (
    <div className="batch-page">
      <div className="batch-page-hero">
        {space.image && <img className="batch-cover" src={space.image} alt="" />}
        <div className="batch-page-shade" />
        {canModerate && (
          <CoverChange onPick={photo => data.setSpacePhoto(space.id, photo)} hasPhoto={!!space.image} />
        )}
        <div className="batch-page-hero-content">
          <span className="hero-chip">
            <LockKeyhole size={12} /> PRIVATE BATCH SPACE
          </span>
          <span className="batch-school-label">
            CLASS OF {space.year}
          </span>
          <h1>{space.name}</h1>
          <p>{space.detail}</p>
          {canEnter && (
            <span className="batch-member-count">
              <UsersRound size={14} />
              {space.members} {space.members === 1 ? "member" : "members"} in the circle
            </span>
          )}
        </div>
      </div>
      {!canEnter ? (
        <section className="batch-gate-card">
          <span className="batch-gate-icon">
            <LockKeyhole size={20} />
          </span>
          <span className="eyebrow">A PRIVATE SPACE FOR YOUR PEOPLE</span>
          {mship?.status === "pending" ? (
            <>
              <h2>Request sent.</h2>
              <p>
                An organizer of {space.name} will review your request. You will
                see the space here once it is approved.
              </p>
            </>
          ) : (
            <>
              <h2>Ask to join this space.</h2>
              <p>
                Members see the batch's directory, gallery and reunion plans. An
                organizer approves each request.
              </p>
              <button
                className="button-primary"
                onClick={() => data.requestJoin(space.id)}
              >
                Request to join <ArrowRight size={15} />
              </button>
            </>
          )}
        </section>
      ) : (
        <>
          <div className="batch-space-toolbar">
            <div>
              <span className="eyebrow">YOUR CLASS, STILL CONNECTED</span>
              <h2>Right where we left off.</h2>
            </div>
            {canModerate ? (
              <button
                className={space.published ? "button-primary" : "button-secondary"}
                onClick={() => data.setPublished(space.id, !space.published)}
              >
                {space.published ? <Globe2 size={15} /> : <LockKeyhole size={15} />}{" "}
                {space.published ? "Published to network" : "Private · click to opt in"}
              </button>
            ) : (
              <span className="publish-pill">
                {space.published ? "Published to network" : "Private"}
              </span>
            )}
          </div>
          <div className="batch-tabs" role="tablist">
            {(["Members", "Map", "Gallery", "Reunion planning"] as const).map(tab => (
              <button
                key={tab}
                role="tab"
                aria-selected={spaceTab === tab}
                className={spaceTab === tab ? "selected" : ""}
                onClick={() => setSpaceTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          {spaceTab === "Map" && (
            <section className="home-panel space-map-panel">
              <div className="space-map-head">
                <div>
                  <span className="eyebrow">SECTION CHART</span>
                  <h3>{space.name}, by section</h3>
                  <p>
                    Sections run across the top, with their people listed below each one.
                    Members who haven’t made a profile yet appear without a photo.
                  </p>
                </div>
              </div>
              <SectionOrgChart
                rootLabel={space.name}
                onOpenProfile={id => {
                  const p = peopleData.find(x => x.id === id);
                  if (p) setProfile(p);
                }}
                people={buildMapPeople([space], data.spaceMembers, peopleData).filter(
                  p => p.spaceId === space.id && p.batch !== "Faculty"
                )}
              />
            </section>
          )}
          {spaceTab === "Gallery" && (
            <SpaceGallery
              spaceName={space.name}
              me={me}
              canModerate={canModerate}
              memories={memories}
              onAdd={m => data.addMemory(m, space.communityId ?? "")}
              onTogglePublic={data.setMemoryPublic}
              onModerate={data.moderateMemory}
              onDelete={data.deleteMemory}
            />
          )}
          {spaceTab === "Reunion planning" && (
            <ReunionPlanner
              spaceId={space.id}
              alumni={peopleData.filter(p => p.batch !== "Faculty")}
              spaceName={space.name}
              reunion={data.reunionsById[space.id]}
              readOnly={!canModerate}
              onChange={next => data.saveReunion(space.id, next)}
            />
          )}
          {spaceTab === "Members" && (
          <>
          <SpaceAdmins
            members={data.spaceMembers[space.id] ?? []}
            meId={me}
            canManage={canModerate}
            autoJoin={space.autoJoin ?? true}
            onToggleAutoJoin={next => data.setSpaceAutoJoin(space.id, next)}
            withProfile={new Set(peopleData.filter(p => p.claimedBy).map(p => p.claimedBy as string))}
            onSetRole={(userId, role) => data.setSpaceRole(space.id, userId, role)}
            onOpenProfile={userId => {
              const p = peopleData.find(x => x.claimedBy === userId);
              if (p) setProfile(p);
            }}
          />
          {isOrganizer && requests.length > 0 && (
            <section className="moderation-queue">
              <h4>Requests to join ({requests.length})</h4>
              <ul className="join-request-list">
                {requests.map(r => (
                  <li key={r.userId}>
                    <b>{r.name}</b>
                    <span className="memory-actions">
                      <button
                        className="button-primary memory-toggle"
                        onClick={() => data.reviewRequest(r, true)}
                      >
                        Approve
                      </button>
                      <button
                        className="button-secondary memory-toggle"
                        onClick={() => data.reviewRequest(r, false)}
                      >
                        Decline
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="batch-space-note">
            <ShieldCheck size={15} />
            <span>
              {space.published
                ? "This space is opted in to the network map."
                : "Only members in this batch can see its people and contact details."}
            </span>
          </div>
          <SectionChart sections={sections} members={members} setProfile={setProfile} />
          </>
          )}
        </>
      )}
    </div>
  );
}

/** Sections in this batch, folded away by default, with a search over section and member names. */
function SectionChart({
  sections,
  members,
  setProfile,
}: {
  sections: string[];
  members: Person[];
  setProfile: (p: Person) => void;
}) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = needle
    ? sections.filter(
        section =>
          section.toLowerCase().includes(needle) ||
          members.some(m => m.section === section && m.name.toLowerCase().includes(needle))
      )
    : sections;
  return (
          <details className="batch-section-chart" open={Boolean(q.trim()) || undefined}>
            <summary className="batch-chart-head">
              <div>
                <span className="eyebrow">SECTION & ROOM CHART</span>
                <h3>We were all part of something.</h3>
              </div>
              <span>{sections.length} {sections.length === 1 ? "section" : "sections"} · {members.length} {members.length === 1 ? "member" : "members"}</span>
            </summary>
            {sections.length > 3 && (
              <ListSearch value={q} onChange={setQ} placeholder="Search sections or members…" />
            )}
            {needle && !shown.length && (
              <NoResults query={q} noun="sections" onClear={() => setQ("")} />
            )}
            {shown.map(section => (
              <div className="batch-section-row" key={section}>
                <div className="batch-section-name">
                  <span>✳</span>
                  <div>
                    <b>{section}</b>
                    <small>Class section</small>
                  </div>
                </div>
                <div className="batch-section-people">
                  {members
                    .filter(person => person.section === section)
                    .map(person => (
                      <button
                        key={person.id}
                        onClick={() => setProfile(person)}
                      >
                        <img src={person.image} alt="" />
                        <span>
                          {person.nickname || person.name.split(" ")[0]}
                        </span>
                      </button>
                    ))}
                </div>
                <span className="batch-section-total">
                  {members.filter(person => person.section === section).length}{" "}
                  shown
                </span>
              </div>
            ))}
            {!members.length && (
              <div className="batch-empty-members">
                <UsersRound size={18} />
                <span>
                  Your class circle is ready. Add classmates from the alumni
                  directory.
                </span>
              </div>
            )}
          </details>
  );
}

function AddFacultyModal({
  faculty,
  onOpenExisting,
  onClose,
  onCreate,
}: {
  faculty: Person[];
  onOpenExisting: (person: Person) => void;
  onClose: () => void;
  onCreate: (
    person: Person,
    opts: { photo?: string; contact?: string }
  ) => Promise<boolean>;
}) {
  const [facultyName, setFacultyName] = useState("");
  const [photo, setPhoto] = useState("");
  const existing = faculty.find(
    person =>
      person.name.trim().toLowerCase() === facultyName.trim().toLowerCase() &&
      facultyName.trim().length > 2
  );
  const [allowSeparate, setAllowSeparate] = useState(false);
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={event => event.target === event.currentTarget && onClose()}
    >
      <section
        className="create-modal create-modal--profile"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-faculty-heading"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <span className="eyebrow">HONOR THE PEOPLE WHO HELPED US GROW</span>
        <h2 id="add-faculty-heading">Add a faculty member.</h2>
        <p>
          Add a teacher, coach, administrator, or staff member to this
          community’s faculty directory.
        </p>
        <form
          onSubmit={async event => {
            event.preventDefault();
            if (existing && !allowSeparate) return;
            const form = new FormData(event.currentTarget);
            const name = String(form.get("fullName")).trim();
            const department = String(form.get("department")).trim();
            const service = String(form.get("service")).trim();
            const role = String(form.get("role")).trim() || "Faculty & Staff";
            const deathYear = Number(form.get("deathYear")) || undefined;
            const ok = await onCreate({
              id: `faculty-${Date.now()}`,
              name,
              nickname: name.split(/\s+/)[0],
              role,
              company: "Faculty & Staff",
              batch: "Faculty",
              year:
                Number(service.match(/\d{4}/)?.[0]) || new Date().getFullYear(),
              section: department,
              department,
              service: service || "Years of service not listed",
              city: "Not listed",
              industry: "Education",
              image: photo || avatarFor(name),
              initials: name
                .split(/\s+/)
                .map(part => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase(),
              color: "blue",
              bio: String(
                form.get("bio") || "A valued member of the school community."
              ),
              deathYear,
              memorial: Boolean(deathYear),
            }, { photo: photo || undefined });
            if (ok) onClose();
          }}
        >
          <PhotoField
            value={photo}
            fallback={avatarFor(facultyName || "?")}
            onChange={setPhoto}
          />
          <label>
            FULL NAME
            <NameCombobox
              value={facultyName}
              onChange={value => {
                setFacultyName(value);
                setAllowSeparate(false);
              }}
              candidates={faculty}
              onPickExisting={person => {
                toast("Already in the faculty directory", {
                  description: `${person.name} is already listed.`,
                });
                onOpenExisting(person);
              }}
              placeholder="Search or type a name, e.g. Jordan Lee"
            />
          </label>
          {existing && !allowSeparate && (
            <div className="duplicate-suggestion">
              <span className="duplicate-suggestion-mark">
                <UsersRound size={17} />
              </span>
              <div>
                <b>{existing.name} is already listed.</b>
                <p>Open their profile instead of creating a duplicate?</p>
                <div>
                  <button type="button" onClick={() => onOpenExisting(existing)}>
                    Open existing profile <ArrowRight size={13} />
                  </button>
                  <button type="button" onClick={() => setAllowSeparate(true)}>
                    Create separate profile
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="create-form-row">
            <label>
              ROLE OR TITLE
              <input name="role" placeholder="e.g. Science Teacher, Coach" />
            </label>
            <label>
              DEPARTMENT
              <input name="department" required placeholder="e.g. Science" />
            </label>
          </div>
          <div className="create-form-row">
            <label>
              YEARS OF SERVICE
              <input name="service" placeholder="e.g. 1998–2024" />
            </label>
            <label>
              YEAR OF DEATH
              <input type="number" name="deathYear" min="1900" max="2100" placeholder="Optional · adds In Memoriam" />
            </label>
          </div>
          <label>
            SHORT BIO OR TRIBUTE
            <textarea
              name="bio"
              rows={3}
              placeholder="A note about their work or what they mean to the community."
            />
          </label>
          <div className="modal-privacy">
            <ShieldCheck size={14} />
            <span>
              Self-serve entry. It is shared with your community and is not
              verified.
            </span>
          </div>
          <button type="submit" className="button-primary create-submit">
            Add faculty member <ArrowRight size={15} />
          </button>
        </form>
      </section>
    </div>
  );
}

function AddClassmateModal({
  faculty,
  peopleData,
  onOpenExisting,
  onClose,
  onCreate,
}: {
  faculty: Person[];
  peopleData: Person[];
  onOpenExisting: (person: Person) => void;
  onClose: () => void;
  onCreate: (
    person: Person,
    opts: { photo?: string; contact?: string; messenger?: string }
  ) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");
  const [mentorName, setMentorName] = useState("");
  const [sectionText, setSectionText] = useState("");
  const [att, setAtt] = useState<Attendance>(emptyAttendance());
  const [messengerError, setMessengerError] = useState("");
  const [allowSeparate, setAllowSeparate] = useState(false);
  const [linked, setLinked] = useState(false);
  const duplicate = peopleData.find(
    person =>
      person.name.trim().toLowerCase() === name.trim().toLowerCase() &&
      name.trim().length > 2
  );

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={event => event.target === event.currentTarget && onClose()}
    >
      <section
        className="create-modal create-modal--profile"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-classmate-heading"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <span className="eyebrow">GROW THE CIRCLE, NOT THE DUPLICATES</span>
        <h2 id="add-classmate-heading">Add a classmate.</h2>
        <p>
          We’ll check published circles for a familiar name before you add a new
          profile.
        </p>
        <form
          onSubmit={async event => {
            event.preventDefault();
            if (duplicate && !allowSeparate) return;
            const form = new FormData(event.currentTarget);
            const messenger = normalizeMessenger(String(form.get("messenger") || ""));
            if (messenger === null) {
              setMessengerError("That doesn’t look like a Facebook or Messenger link. Try facebook.com/yourname or m.me/yourname, or leave it empty.");
              return;
            }
            setMessengerError("");
            const fullName = String(form.get("fullName")).trim();
            const year = Number(form.get("batchYear"));
            const deathYear = Number(form.get("deathYear")) || undefined;
            const nickname = String(form.get("nickname") || "").trim();
            const ok = await onCreate({
              id: `local-${Date.now()}`,
              name: fullName,
              nickname: nickname || fullName.split(" ")[0],
              role: "Alumni member",
              company: "Community member",
              batch: `Batch ${year}`,
              year,
              section: String(form.get("section") || "Unlisted"),
              city: String(form.get("city") || ""),
              industry: String(form.get("industry") || "Other"),
              image: photo || avatarFor(fullName),
              initials: fullName
                .split(/\s+/)
                .map(part => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase(),
              color: "blue",
              bio: String(
                form.get("bio") || "A new member of the alumni community."
              ),
              birthYear: Number(form.get("birthYear")) || undefined,
              deathYear,
              memorial: Boolean(deathYear),
              emailOrSocial: String(form.get("contact") || "") || undefined,
              mentor: String(form.get("mentor") || "") || undefined,
              attendance: att.attendance,
              yearsAtSchool: att.attendance === "studied" ? att.yearsAtSchool.trim() || undefined : undefined,
              wentOnTo: att.attendance === "studied" ? att.wentOnTo.trim() || undefined : undefined,
              attendanceHidden: att.attendance === "studied" ? att.hidden : false,
            }, {
              photo: photo || undefined,
              contact: String(form.get("contact") || "").trim() || undefined,
              messenger: messenger || undefined,
            });
            if (ok) onClose();
          }}
        >
          <PhotoField
            value={photo}
            fallback={avatarFor(name || "?")}
            onChange={setPhoto}
          />
          <label>
            FULL NAME
            <NameCombobox
              value={name}
              onChange={value => {
                setName(value);
                setAllowSeparate(false);
                setLinked(false);
              }}
              candidates={peopleData}
              onPickExisting={person => {
                toast("Already in the directory", {
                  description: `${person.name} is already listed.`,
                });
                onOpenExisting(person);
              }}
              placeholder="Search or type a name, e.g. Jordan Lee"
            />
          </label>
          {duplicate && !linked && (
            <div className="duplicate-suggestion">
              <span className="duplicate-suggestion-mark">
                <UsersRound size={17} />
              </span>
              <div>
                <b>
                  We may already know{" "}
                  {duplicate.nickname || duplicate.name.split(" ")[0]}.
                </b>
                <p>
                  {duplicate.name} appears in {duplicate.batch}
                  {duplicate.section ? ` · ${duplicate.section}` : ""}. Link to
                  this existing profile instead of creating a duplicate?
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setLinked(true);
                      toast.success("Profile link suggested", {
                        description: `${duplicate.name} is already in this directory.`,
                      });
                      onClose();
                    }}
                  >
                    Link existing profile <ArrowRight size={13} />
                  </button>
                  <button type="button" onClick={() => setAllowSeparate(true)}>
                    Create separate profile
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="create-form-row">
            <label>
              PREFERRED NAME
              <input name="nickname" placeholder="Optional" />
            </label>
            <label>
              BATCH YEAR
              <input
                required
                type="number"
                name="batchYear"
                min="1900"
                max="2100"
                placeholder="e.g. 2008"
              />
            </label>
          </div>
          <div className="create-form-row">
            <label>
              SECTION / ROOM
              <SectionPicker value={sectionText} onChange={setSectionText} people={peopleData} placeholder="Search or type, e.g. Orchid" />
            </label>
            <label>
              ADVISER / MENTOR
              <FacultyPicker value={mentorName} onChange={setMentorName} faculty={faculty} />
            </label>
          </div>
          <AttendanceFields value={att} onChange={setAtt} subject="they" />
          <div className="create-form-row">
            <label>
              CURRENT CITY
              <input name="city" placeholder="City, country" />
            </label>
            <label>
              INDUSTRY OR ROLE
              <input name="industry" placeholder="e.g. Healthcare" />
            </label>
          </div>
          <details className="more-details">
            <summary>More details (optional): birth and death year, bio, contact</summary>
          <div className="create-form-row">
            <label>
              BIRTH YEAR
              <input
                type="number"
                name="birthYear"
                min="1900"
                max="2100"
                placeholder="Optional"
              />
            </label>
            <label>
              YEAR OF DEATH
              <input
                type="number"
                name="deathYear"
                min="1900"
                max="2100"
                placeholder="Optional · adds In Memoriam"
              />
            </label>
          </div>
          <label>
            A SHORT BIO OR TRIBUTE
            <textarea
              name="bio"
              rows={2}
              placeholder="A favorite memory, what they do, or a tribute."
            />
          </label>
          <label>
            PRIVATE EMAIL OR SOCIAL
            <input
              name="contact"
              placeholder="Optional · only for the batch space"
            />
          </label>
          <label>
            MESSENGER OR FACEBOOK LINK (OPT-IN)
            <input
              name="messenger"
              aria-invalid={Boolean(messengerError)}
              aria-describedby={messengerError ? "add-messenger-error" : undefined}
              onChange={() => setMessengerError("")}
              placeholder="Optional · facebook.com/name or m.me/name"
            />
            <FieldError id="add-messenger-error" message={messengerError} />
          </label>
          </details>
          {duplicate && !allowSeparate ? (
            <button
              type="submit"
              className="button-primary create-submit"
              disabled
            >
              Create profile <ArrowRight size={15} />
            </button>
          ) : (
            <button type="submit" className="button-primary create-submit">
              Add to the directory <ArrowRight size={15} />
            </button>
          )}
          <div className="modal-privacy">
            <LockKeyhole size={14} />
            <span>
              Contact details stay private to the batch space.
            </span>
          </div>
        </form>
      </section>
    </div>
  );
}
