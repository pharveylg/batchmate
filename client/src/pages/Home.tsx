import { useEffect, useMemo, useState } from "react";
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
  Network,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { BatchmateShell } from "@/components/BatchmateShell";
import { NameCombobox } from "@/components/NameCombobox";
import { PhotoField } from "@/components/PhotoField";
import { ReunionPlanner } from "@/components/ReunionPlanner";
import { useStoredState } from "@/hooks/useStoredState";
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
      "Private circles for the batches, chapters, and shared stories that bring us together.",
  },
  "/b/faculty": {
    eyebrow: "THE PEOPLE WHO TAUGHT US",
    title: "Teachers. Coaches. Lifelong guides.",
    description:
      "Meet the faculty and staff whose influence travels from one class to the next.",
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

export default function Home() {
  const [path, navigate] = useLocation();
  const [communities, setCommunities] = useState<
    Array<{ slug: string; schoolName: string }>
  >(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(
        window.localStorage.getItem("batchmate-communities") || "[]"
      );
    } catch {
      return [];
    }
  });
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
  ];
  const firstSegment = `/${path.split("/").filter(Boolean)[0] || ""}`;
  const hasCommunitySegment =
    !globalPaths.includes(firstSegment) && firstSegment !== "/";
  const activeSlug = hasCommunitySegment
    ? path.split("/").filter(Boolean)[0]
    : "";
  const community = communities.find(item => item.slug === activeSlug);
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
  const [profile, setProfile] = useState<Person | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [facultyOpen, setFacultyOpen] = useState(false);
  const [localPeople, setLocalPeople] = useStoredState<Person[]>(
    "batchmate-people",
    []
  );
  const [localSpaces, setLocalSpaces] = useStoredState<Space[]>(
    "batchmate-spaces",
    []
  );
  const [publicationUpdates, setPublicationUpdates] = useStoredState<
    Record<string, boolean>
  >("batchmate-publication", {});
  const [reunions, setReunions] = useStoredState<Record<string, Reunion>>(
    "batchmate-reunions",
    {}
  );
  const setReunion = (spaceName: string, next: Reunion | null) =>
    setReunions(current => {
      const copy = { ...current };
      if (next) copy[spaceName] = next;
      else delete copy[spaceName];
      return copy;
    });
  const [homecoming, setHomecoming] = useStoredState<Reunion | null>(
    "batchmate-homecoming",
    null
  );
  const [memories, setMemories] = useStoredState<Memory[]>(
    "batchmate-memories",
    []
  );
  const peopleData = localPeople;
  const facultyData = useMemo(
    () => peopleData.filter(person => person.batch === "Faculty"),
    [peopleData]
  );
  const spacesData = useMemo(
    () =>
      localSpaces.map(space => ({
        ...space,
        published: publicationUpdates[space.name] ?? space.published,
      })),
    [localSpaces, publicationUpdates]
  );
  useEffect(() => {
    const copied = () =>
      toast.success("Community link copied", {
        description: "Send it to someone who belongs here.",
      });
    window.addEventListener("batchmate:copied", copied);
    return () => window.removeEventListener("batchmate:copied", copied);
  }, []);
  const content =
    path === "/" ? (
      <WorkflowHome navigate={navigate} />
    ) : path === "/setup" ? (
      <SetupCommunity
        onSave={(name, slug) => {
          if (communities.some(item => item.slug === slug)) {
            toast.error(
              "That community slug is already in use in this browser."
            );
            return;
          }
          const next = [...communities, { slug, schoolName: name }];
          setCommunities(next);
          window.localStorage.setItem(
            "batchmate-communities",
            JSON.stringify(next)
          );
          toast.success("Alumni community created", {
            description: `Your community is at /${slug}. Communities are saved in this browser only.`,
          });
          navigate(`/${slug}`);
        }}
      />
    ) : path === "/classmates" ? (
      <ClassmateWorkflow
        peopleData={peopleData}
        setProfile={setProfile}
        onAdd={() => setAddOpen(true)}
      />
    ) : path === "/how-it-works" ? (
      <HowItWorks navigate={navigate} />
    ) : !community && hasCommunitySegment ? (
      <div className="guided-page">
        <span className="eyebrow">COMMUNITY NOT FOUND</span>
        <h1>That school link isn’t registered here.</h1>
        <p>
          Set up a new community or check the slug in the link. Communities are
          saved in the current browser only.
        </p>
        <button className="button-primary" onClick={() => navigate("/setup")}>
          Set up an alumni community <ArrowRight size={15} />
        </button>
      </div>
    ) : routePath === "/" && community ? (
      <Dashboard
        navigate={communityNavigate}
        setProfile={setProfile}
        peopleData={peopleData}
        spacesData={spacesData}
      />
    ) : routePath === "/directory" ? (
      <Directory
        peopleData={peopleData}
        setProfile={setProfile}
        onAdd={() => setAddOpen(true)}
      />
    ) : routePath === "/network" ? (
      <NetworkPage spacesData={spacesData} peopleData={peopleData} />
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
        peopleData={peopleData}
        memories={memories}
        setMemories={setMemories}
        setProfile={setProfile}
      />
    ) : routePath === "/homecoming" ? (
      <HomecomingPage
        header={<PageHeader path="/homecoming" />}
        homecoming={homecoming}
        setHomecoming={setHomecoming}
        peopleData={peopleData}
      />
    ) : routePath.startsWith("/b/") ? (
      <BatchSpacePage
        slug={routePath.slice(3)}
        peopleData={peopleData}
        spacesData={spacesData}
        setProfile={setProfile}
        reunions={reunions}
        setReunion={setReunion}
        memories={memories}
        setMemories={setMemories}
        onPublishChange={(name, published) =>
          setPublicationUpdates(current => ({ ...current, [name]: published }))
        }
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
      schoolName={schoolName || "Batchmate"}
      communitySlug={community?.slug}
    >
      {content}
      {profile && (
        <ProfileModal person={profile} onClose={() => setProfile(null)} />
      )}
      {createOpen && (
        <CreateSpaceModal
          onClose={() => setCreateOpen(false)}
          onCreate={space => setLocalSpaces(current => [space, ...current])}
        />
      )}
      {addOpen && (
        <AddClassmateModal
          peopleData={peopleData}
          onOpenExisting={person => {
            setAddOpen(false);
            setProfile(person);
          }}
          onClose={() => setAddOpen(false)}
          onCreate={person => setLocalPeople(current => [person, ...current])}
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
          onCreate={person => setLocalPeople(current => [...current, person])}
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
      text: "See how alumni, batches, chapters, and mentors connect.",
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
        <span>batchmate</span>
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
}: {
  onSave: (name: string, slug: string) => void;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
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
          if (submittedName && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(submittedSlug))
            onSave(submittedName, submittedSlug);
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
        <label htmlFor="community-slug">YOUR COMMUNITY URL SLUG</label>
        <div className="slug-input-wrap">
          <span>/</span>
          <input
            id="community-slug"
            name="communitySlug"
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
        <small>
          Your community will have its own address: /
          {slug || "your-school-name"}
        </small>
        <small>
          Slugs are unique among communities registered in this browser. A
          production service would check uniqueness for all users and publish a
          shared permanent link.
        </small>
        <button className="button-primary" type="submit">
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
}: {
  peopleData: Person[];
  setProfile: (person: Person) => void;
  onAdd: () => void;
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
        <a className="button-secondary" href="/directory">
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
        Start with a school community, build batch and chapter spaces, then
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
          <b>Please note:</b> profiles, passcodes, and school settings are saved
          in this browser only. There are no accounts or shared database yet,
          and passcodes are not secure.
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
}: {
  navigate: (p: string) => void;
  setProfile: (p: Person) => void;
  peopleData: Person[];
  spacesData: Space[];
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
      <section className="dashboard-intro">
        <div>
          <h1>
            Welcome<span className="period">.</span>
          </h1>
          <p>
            {peopleData.length || spacesData.length
              ? "Here is where your community stands."
              : "Your community is empty so far. Start by creating a space or adding a classmate."}
          </p>
        </div>
        <button
          className="button-secondary"
          onClick={() => navigate("/spaces")}
        >
          <UsersRound size={16} /> Batch spaces
        </button>
      </section>
      <section className="stats-row">
        <Stat
          icon={<UsersRound size={17} />}
          value={String(alumni.length)}
          label="alumni in the directory"
          change=""
        />
        <Stat
          icon={<Globe2 size={17} />}
          value={String(spacesData.length)}
          label="batch & chapter spaces"
          change={`${spacesData.filter(s => s.published).length} published`}
        />
        <Stat
          icon={<Heart size={17} />}
          value={String(faculty)}
          label="faculty & staff"
          change=""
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
            <NetworkGraph compact people={peopleData} />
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
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  change: string;
}) {
  return (
    <div className="stat-item">
      <span className="stat-icon">{icon}</span>
      <div>
        <b>{value}</b>
        <small>{label}</small>
        {change && <span>{change}</span>}
      </div>
    </div>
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
  const [section, setSection] = useState("All sections/orgs");
  const [industry, setIndustry] = useState("All industries");
  const [location, setLocation] = useState("All locations");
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
          (section === "All sections/orgs" || p.section === section) &&
          (industry === "All industries" || p.industry === industry) &&
          (location === "All locations" || p.city.includes(location))
      ),
    [alumni, query, batch, section, industry, location]
  );
  const reset = () => {
    setQuery("");
    setBatch("All years");
    setSection("All sections/orgs");
    setIndustry("All industries");
    setLocation("All locations");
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
            placeholder="Search by name, memory, or what they do..."
          />
          <kbd>⌘ F</kbd>
        </label>
        <button
          className={`button-secondary filter-toggle ${activeFilters ? "filter-on" : ""}`}
          onClick={() => setActiveFilters(!activeFilters)}
        >
          <Filter size={16} /> Filters <ChevronDown size={14} />
        </button>
        <div className="directory-view-count">
          {filtered.length} people <span>·</span> across{" "}
          {new Set(alumni.map(p => p.year)).size} batches
        </div>
      </div>
      {activeFilters && (
        <div className="filter-row">
          <label>
            GRADUATION YEAR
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
            SECTION / ORG
            <select value={section} onChange={e => setSection(e.target.value)}>
              <option>All sections/orgs</option>
              {Array.from(new Set(alumni.map(p => p.section)))
                .filter(Boolean)
                .sort()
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
              {Array.from(
                new Set(
                  alumni.map(p => p.city.split(",")[0].trim()).filter(Boolean)
                )
              )
                .sort()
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
              className="directory-card"
              key={person.id}
              onClick={() => setProfile(person)}
            >
              <div className="directory-card-top">
                <img className="directory-avatar" src={person.image} alt="" />
                <span className="online-dot" title="In the community" />
              </div>
              <div className="directory-card-main">
                <span className="profile-batch">
                  {person.batch} <i>·</i> {person.section}
                </span>
                <h3>{person.name}</h3>
                <p>{person.role}</p>
                <span className="company-line">{person.company}</span>
              </div>
              <div className="directory-card-foot">
                <span>
                  <MapPin size={13} />
                  {person.city.split(",")[0] || "—"}
                </span>
                <span className="connect-mark">
                  <ArrowUpRight size={15} />
                </span>
              </div>
              {person.mentor && (
                <div className="mentor-badge">
                  <span>✳</span> Mentored by {person.mentor}
                </div>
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
}: {
  spacesData: Space[];
  peopleData: Person[];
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
        {["Members", "Batches & chapters"].map(label => (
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
            people across {new Set(peopleData.map(p => p.batch)).size} circles
          </small>
        </div>
        <i />
        <div>
          <b>{peopleData.filter(p => p.batch === "Faculty").length}</b>
          <small>faculty bridges</small>
        </div>
        <span className="network-summary-note">
          <ShieldCheck size={15} /> Private batches stay off the public map.
        </span>
      </div>
      <section className="large-network-card">
        {view === "Members" ? (
          <>
            <NetworkGraph people={peopleData} />
            <div className="network-caption">
              <span>
                <span className="caption-dot" /> Each line is a shared batch,
                mentor, or chapter link.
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
      <section className="bridge-callout">
        <span className="bridge-star">✳</span>
        <div>
          <b>Some of the best connections started with a teacher.</b>
          <p>See how faculty, coaches, and mentors connect the years.</p>
        </div>
        <a href="/b/faculty">
          Meet the bridges <ArrowRight size={15} />
        </a>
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
          href={`/b/${space.name.toLowerCase().replaceAll(" ", "-")}`}
        >
          <span className="overview-node-seal">
            <UsersRound size={18} />
          </span>
          <b>{space.name}</b>
          <small>{space.members} members · opted in</small>
        </a>
      ))}
      <a className="overview-faculty-node" href="/b/faculty">
        <span>✳</span>
        <b>Faculty & Staff</b>
        <small>Verified bridge</small>
      </a>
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
  const available =
    view === "All spaces"
      ? spacesData
      : spacesData.filter(s => s.name.startsWith("Batch"));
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
            Your batch space is yours. Publishing to the alumni map is always a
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
      {!available.length && (
        <div className="empty-state">
          <div className="empty-icon">
            <UsersRound size={22} />
          </div>
          <h3>No spaces yet.</h3>
          <p>Start the first batch or chapter space for your community.</p>
          <button className="button-primary" onClick={onCreate}>
            <Plus size={16} /> Start a new circle
          </button>
        </div>
      )}
      <div className="spaces-grid">
        {available.map(space => (
          <article className="space-card" key={space.name}>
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
                  onClick={() =>
                    navigate(
                      `/b/${space.name.toLowerCase().replaceAll(" ", "-")}`
                    )
                  }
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
          <b>Not seeing your chapter?</b>
          <p>
            Any batch representative can start a space with a name, graduation
            year, and passcode.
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
                toast(
                  "Faculty entries are saved in this browser only."
                )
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
          <span className="eyebrow">A BRIDGE ACROSS THE YEARS</span>
          <h2>Teachers, coaches & guides</h2>
        </div>
        <span className="faculty-count">
          <UsersRound size={15} /> {faculty.length} profiles <i>·</i>{" "}
          {
            new Set(faculty.map(person => person.department).filter(Boolean))
              .size
          }{" "}
          departments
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
      <div className="faculty-grid">
        {faculty.map(person => (
          <button
            key={person.id}
            className="faculty-card"
            onClick={() => setProfile(person)}
          >
            <img src={person.image} alt="" />
            <div className="faculty-card-info">
              <span className="faculty-service">
                {person.service} <i>·</i> {person.department}
              </span>
              <h3>{person.name}</h3>
              <p>{person.role}</p>
            </div>
            <ArrowUpRight className="faculty-arrow" size={18} />
          </button>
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
  const departed = peopleData.filter(p => p.memorial);
  return (
    <div className="memorial-page">
      <PageHeader
        path="/memorials"
        action={
          <span className="memorial-count">
            <Heart size={15} /> {departed.length} lives remembered
          </span>
        }
      />
      {!departed.length && (
        <div className="empty-state">
          <h3>No memorial entries yet.</h3>
          <p>
            Adding a death year to a profile places them here automatically.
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
                <Heart size={12} /> IN MEMORIAM
              </span>
            </button>
            <div className="memorial-card-text">
              <span className="eyebrow">
                {person.batch} <i>·</i> {person.section}
              </span>
              <h3>{person.name}</h3>
              <span className="memorial-years">
                {person.year}–{person.deathYear} <i>·</i> {person.role}
              </span>
              <p>“{person.bio}”</p>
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
  onClose,
}: {
  person: Person;
  onClose: () => void;
}) {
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
          </div>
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
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (space: Space) => void;
}) {
  const [done, setDone] = useState(false);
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
              This space is saved in this browser and starts private.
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
              Give your batch or chapter a name, year, and passcode. It
              starts private.
            </p>
            <form
              onSubmit={e => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                onCreate({
                  name: String(form.get("spaceName")),
                  detail: "A new private circle, started by its batch organizer.",
                  members: 1,
                  year: String(form.get("graduationYear")),
                  published: false,
                  tint: "blue",
                  image: "",
                  tag: "",
                });
                setDone(true);
              }}
            >
              <label>
                SPACE NAME
                <input
                  required
                  name="spaceName"
                  placeholder="e.g. Batch 2026 or Debate Society"
                />
              </label>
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
                <label>
                  PASSCODE
                  <input
                    required
                    type="password"
                    minLength={4}
                    placeholder="At least 4 characters"
                  />
                </label>
              </div>
              <div className="modal-privacy">
                <LockKeyhole size={15} />
                <span>
                  Private by default. Your passcode is not stored securely yet.
                </span>
              </div>
              <button type="submit" className="button-primary create-submit">
                Create private space <ArrowRight size={15} />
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
  peopleData,
  spacesData,
  setProfile,
  reunions,
  setReunion,
  memories,
  setMemories,
  onPublishChange,
}: {
  slug: string;
  peopleData: Person[];
  spacesData: Array<Space>;
  setProfile: (person: Person) => void;
  reunions: Record<string, Reunion>;
  setReunion: (spaceName: string, next: Reunion | null) => void;
  memories: Memory[];
  setMemories: (updater: (current: Memory[]) => Memory[]) => void;
  onPublishChange: (name: string, published: boolean) => void;
}) {
  const space = spacesData.find(
    item => item.name.toLowerCase().replaceAll(" ", "-") === slug
  );
  const [unlocked, setUnlocked] = useState(false);
  const [spaceTab, setSpaceTab] = useState<"Members" | "Gallery" | "Reunion planning">(
    "Members"
  );
  const [published, setPublished] = useState(space?.published ?? false);
  const members = peopleData.filter(
    person => space && person.batch === space.name
  );
  const sections = Array.from(new Set(members.map(person => person.section)));

  if (!space) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <UsersRound size={22} />
        </div>
        <h3>We couldn't find that circle.</h3>
        <p>Try the spaces directory to find a batch or chapter.</p>
        <a className="button-secondary" href="/spaces">
          Browse batch spaces
        </a>
      </div>
    );
  }

  return (
    <div className="batch-page">
      <div className="batch-page-hero">
        {space.image && (
          <img src={space.image} alt="Alumni gathered together" />
        )}
        <div className="batch-page-shade" />
        <div className="batch-page-hero-content">
          <span className="hero-chip">
            <LockKeyhole size={12} /> PRIVATE BATCH SPACE
          </span>
          <span className="batch-school-label">
            CLASS OF {space.year}
          </span>
          <h1>{space.name}</h1>
          <p>{space.detail}</p>
          <span className="batch-member-count">
            <UsersRound size={14} />
            {space.members} classmates in the circle
          </span>
        </div>
      </div>
      {!unlocked ? (
        <section className="batch-gate-card">
          <span className="batch-gate-icon">
            <LockKeyhole size={20} />
          </span>
          <span className="eyebrow">A PRIVATE SPACE FOR YOUR PEOPLE</span>
          <h2>Good to see you back.</h2>
          <p>
            Enter the passcode to open this batch's member directory,
            section groups, and class updates.
          </p>
          <form
            onSubmit={event => {
              event.preventDefault();
              setUnlocked(true);
            }}
          >
            <label htmlFor="batch-passcode">PASSCODE</label>
            <div>
              <input
                id="batch-passcode"
                type="password"
                minLength={4}
                required
                placeholder="Enter your passcode"
              />
              <button className="button-primary">
                Enter this space <ArrowRight size={15} />
              </button>
            </div>
          </form>
          <small>
            <ShieldCheck size={13} /> Any passcode of 4+ characters opens the
            space; this is not a secure login yet.
          </small>
        </section>
      ) : (
        <>
          <div className="batch-space-toolbar">
            <div>
              <span className="eyebrow">YOUR CLASS, STILL CONNECTED</span>
              <h2>Right where we left off.</h2>
            </div>
            <button
              className={published ? "button-primary" : "button-secondary"}
              onClick={() => {
                const next = !published;
                setPublished(next);
                onPublishChange(space.name, next);
                toast.success(
                  next
                    ? "Published to the network map"
                    : "Space returned to private",
                  {
                    description:
                      "Publishing is saved in this browser only.",
                  }
                );
              }}
            >
              {published ? <Globe2 size={15} /> : <LockKeyhole size={15} />}{" "}
              {published ? "Published to network" : "Private · click to opt in"}
            </button>
          </div>
          <div className="batch-tabs" role="tablist">
            {(["Members", "Gallery", "Reunion planning"] as const).map(tab => (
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
          {spaceTab === "Gallery" && (
            <SpaceGallery
              spaceName={space.name}
              memories={memories}
              setMemories={setMemories}
            />
          )}
          {spaceTab === "Reunion planning" && (
            <ReunionPlanner
              alumni={peopleData.filter(p => p.batch !== "Faculty")}
              spaceName={space.name}
              reunion={reunions[space.name]}
              onChange={next => setReunion(space.name, next)}
            />
          )}
          {spaceTab === "Members" && (
          <>
          <div className="batch-space-note">
            <ShieldCheck size={15} />
            <span>
              {published
                ? "This space is opted in to the network map."
                : "Only members in this batch can see its people and contact details."}
            </span>
          </div>
          <section className="batch-section-chart">
            <div className="batch-chart-head">
              <div>
                <span className="eyebrow">SECTION & ORG CHART</span>
                <h3>We were all part of something.</h3>
              </div>
              <span>{sections.length} sections</span>
            </div>
            {sections.map(section => (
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
          </section>
          <section className="batch-mentor-strip">
            <span>✳</span>
            <div>
              <b>A bridge across the years</b>
              <p>
                Class advisers, coaches, and mentors connect this batch to the
                rest of the school.
              </p>
            </div>
            <a href="/b/faculty">
              Meet faculty & staff <ArrowRight size={14} />
            </a>
          </section>
          </>
          )}
        </>
      )}
    </div>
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
  onCreate: (person: Person) => void;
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
          onSubmit={event => {
            event.preventDefault();
            if (existing && !allowSeparate) return;
            const form = new FormData(event.currentTarget);
            const name = String(form.get("fullName")).trim();
            const department = String(form.get("department")).trim();
            const service = String(form.get("service")).trim();
            const role = String(form.get("role")).trim() || "Faculty & Staff";
            onCreate({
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
            });
            toast.success("Faculty profile added", {
              description:
                "It now appears in this browser’s faculty directory.",
            });
            onClose();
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
          <label>
            YEARS OF SERVICE
            <input name="service" placeholder="e.g. 1998–2024" />
          </label>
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
              Self-serve entry. It is visible in this browser only and is
              not submitted for verification.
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
  peopleData,
  onOpenExisting,
  onClose,
  onCreate,
}: {
  peopleData: Person[];
  onOpenExisting: (person: Person) => void;
  onClose: () => void;
  onCreate: (person: Person) => void;
}) {
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");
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
          onSubmit={event => {
            event.preventDefault();
            if (duplicate && !allowSeparate) return;
            const form = new FormData(event.currentTarget);
            const fullName = String(form.get("fullName")).trim();
            const year = Number(form.get("batchYear"));
            const deathYear = Number(form.get("deathYear")) || undefined;
            const nickname = String(form.get("nickname") || "").trim();
            onCreate({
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
            });
            toast.success("Classmate added", {
              description: "Saved in this browser only.",
            });
            onClose();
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
              GRADUATION YEAR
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
              SECTION / ORG
              <input name="section" placeholder="e.g. Orchid" />
            </label>
            <label>
              ADVISER / MENTOR
              <input name="mentor" placeholder="Optional" />
            </label>
          </div>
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
              DEATH YEAR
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
              Contact details stay private to the batch space. New entries are
              saved in this browser only.
            </span>
          </div>
        </form>
      </section>
    </div>
  );
}
