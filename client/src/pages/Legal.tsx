import "./reunion.css";

const UPDATED = "December 1, 2026";

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="legal-page">
      <a className="legal-brand" href="/">
        <img src="/assets/batchmate-logo.png" alt="" />
        <span>
          <i>my</i>BatchMate
        </span>
      </a>
      <h1>{title}</h1>
      <p className="legal-updated">Last updated {UPDATED}</p>
      {children}
      <p className="legal-foot">
        <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a> ·{" "}
        <a href="/">Back to myBatchMate</a>
      </p>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <Shell title="Privacy Policy">
      <p>
        myBatchMate helps school alumni find their batchmates, join private school
        communities and plan reunions. This page explains what information the app
        keeps and who can see it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Your account:</b> your email address and name. If you sign in with Google, we
          receive only your name and email address from Google. We do not read your
          contacts, files or anything else in your Google account.
        </li>
        <li>
          <b>Profile details:</b> what you or a classmate enter for a profile, such as name,
          nickname, batch, section, city, job, company, bio and a photo.
        </li>
        <li>
          <b>Optional contact details:</b> an email or social handle and a Facebook or
          Messenger link. These are shared only if someone chooses to add them.
        </li>
        <li>
          <b>Community activity:</b> join requests, profile claims, photos and notes you
          upload, reunion plans, and any feedback you send to the admin.
        </li>
      </ul>

      <h2>Who can see it</h2>
      <ul>
        <li>Each school community is private. Only people approved by its owner can see its profiles, batch spaces and photos.</li>
        <li>Contact details and Messenger links are visible only to members of that person’s batch space.</li>
        <li>Photos shared publicly are reviewed by an organizer or admin before they appear.</li>
        <li>Communities that choose to be listed in the directory show only their name, category and member count to signed-in users.</li>
        <li>Feedback you send is visible only to you and the app admin.</li>
      </ul>

      <h2>How it is stored</h2>
      <p>
        Data is stored with Supabase (database, sign-in and file storage) and the app is
        hosted on Vercel. Email notifications to the admin are sent through Resend, and
        sign-in emails through a standard email provider. We do not sell your data, show
        ads, or share it with advertisers.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can edit your profile, change or remove your photo, and remove your Messenger link at any time.</li>
        <li>You can release a claimed profile.</li>
        <li>
          To delete your account and the profile information tied to it, send a note through
          the Feedback page in the app and the admin will remove it.
        </li>
      </ul>

      <h2>Changes</h2>
      <p>If this policy changes, we will update the date at the top of this page.</p>
    </Shell>
  );
}

export function TermsPage() {
  return (
    <Shell title="Terms of Service">
      <p>
        By using myBatchMate you agree to these simple terms. If you do not agree, please
        do not use the app.
      </p>

      <h2>Using the app</h2>
      <ul>
        <li>myBatchMate is for alumni, faculty and staff and the people who connect them. Be honest about who you are.</li>
        <li>Only add information about other people that you are comfortable sharing with their community, and remove it if they ask.</li>
        <li>Do not upload content that is unlawful, hateful, harassing, or that you do not have the right to share.</li>
        <li>Do not try to access communities, profiles or data you have not been approved to see, or to disrupt the service.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        You keep ownership of the photos and text you add. You allow myBatchMate to store
        and show them to the people you share them with inside the app. Community owners
        and admins may remove content or members that break these terms.
      </p>

      <h2>Communities and approval</h2>
      <p>
        Each school community is run by its owner, who approves who can join. Joining,
        claiming a profile and renaming a community may need approval.
      </p>

      <h2>No guarantees</h2>
      <p>
        myBatchMate is a community project provided as is, without warranties. We may
        change, pause or stop the app, and we are not liable for losses from using it.
        Messenger links open Facebook’s own service, which has its own terms.
      </p>

      <h2>Contact and changes</h2>
      <p>
        Questions or requests can be sent through the Feedback page in the app. We may
        update these terms and will change the date above when we do.
      </p>
    </Shell>
  );
}
