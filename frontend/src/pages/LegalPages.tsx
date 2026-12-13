import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle';

/** Set VITE_CONTACT_EMAIL when deploying so people know where to send privacy questions. */
const CONTACT_EMAIL: string | undefined = import.meta.env.VITE_CONTACT_EMAIL || undefined;
const UPDATED = '13 December 2026';

function Contact() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-signal-text underline">
      {CONTACT_EMAIL}
    </a>
  ) : (
    <>the person who runs this copy of Departures</>
  );
}

function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  usePageTitle(title);
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="font-board text-3xl font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>
      <p className="mt-6 text-lg">{intro}</p>
      <p className="mt-4 rounded-md border border-hairline bg-panel p-4 text-sm text-muted">
        Just so you know, Departures is a demo project made for a coding assessment. It doesn&apos;t sell real
        tickets or take any payments.
      </p>
      <div className="legal mt-8 grid gap-8">{children}</div>
      <nav aria-label="Other legal pages" className="mt-12 flex flex-wrap gap-4 border-t border-hairline pt-6 text-sm">
        <Link to="/privacy" className="underline underline-offset-4">
          Privacy Policy
        </Link>
        <Link to="/terms" className="underline underline-offset-4">
          Terms
        </Link>
        <Link to="/cookies" className="underline underline-offset-4">
          Cookie Policy
        </Link>
      </nav>
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h2 className="font-board text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const tableClass = 'w-full border-collapse text-left text-sm [&_td]:border-t [&_td]:border-hairline [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top [&_th]:pb-2 [&_th]:pr-4';

export function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="Here&apos;s what we keep about you, why we keep it, who gets to see it, and how to get a copy or have it deleted."
    >
      <Section title="What we collect and why">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Why</th>
                <th scope="col">When</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Name, email and password</td>
                <td>To create your account and let you log in. The password is stored only as a bcrypt hash, never as text.</td>
                <td>Sign-up</td>
              </tr>
              <tr>
                <td>When you accepted these terms</td>
                <td>A record that you agreed to the Terms and read this policy.</td>
                <td>Sign-up</td>
              </tr>
              <tr>
                <td>Bookings: event, tickets, total price, booking and cancellation times, status</td>
                <td>To reserve your seats, show them in My bookings and let you cancel.</td>
                <td>When you book</td>
              </tr>
              <tr>
                <td>Photo, prefix, first and last name, suffix, social handle, address</td>
                <td>Optional. Only stored if you add them on your profile, and you can clear them at any time.</td>
                <td>Only if you add them</td>
              </tr>
              <tr>
                <td>Email address of a failed login</td>
                <td>To block password guessing after 5 wrong attempts. Kept in the server&apos;s memory for at most 15 minutes, never written to the database.</td>
                <td>Wrong password</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          The company that hosts a running copy of Departures may keep standard server logs, such as IP addresses and
          request times, under its own policy.
        </p>
      </Section>

      <Section title="What we don't do">
        <ul className="list-disc space-y-1 pl-5">
          <li>No advertising, analytics or tracking of any kind.</li>
          <li>No selling or sharing of your data.</li>
          <li>No third-party scripts or fonts: everything loads from this site. The QR code on your ticket is made in your browser.</li>
          <li>
            No payments. An event may link to its organiser&apos;s own website. That site has its own privacy policy,
            and Departures shares nothing with it.
          </li>
        </ul>
      </Section>

      <Section title="Who can see your data">
        <p>
          You can see everything on your profile and in My bookings. Admins, who run the events, can see the name, email,
          photo, tickets and booking status of the people who booked each event. Nobody else can.
        </p>
      </Section>

      <Section title="How long we keep it">
        <ul className="list-disc space-y-1 pl-5">
          <li>Your account and profile: until you delete your account.</li>
          <li>
            Bookings: upcoming bookings are cancelled when you delete your account. Past bookings are kept, with your
            name and details removed, as the booking history the site must keep.
          </li>
          <li>Failed-login records: 15 minutes at most.</li>
          <li>
            Data in your browser: see the <Link to="/cookies" className="font-semibold text-signal-text underline">Cookie Policy</Link>.
          </li>
        </ul>
      </Section>

      <Section title="Your rights and how to use them">
        <p>Depending on where you live, laws such as the EU GDPR or India&apos;s Digital Personal Data Protection Act 2023 give you rights over your data. You can use the main ones yourself, straight away:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>See and take a copy:</strong> use Download my data on your{' '}
            <Link to="/profile" className="font-semibold text-signal-text underline">profile</Link>. You get a JSON file of everything stored about you.
          </li>
          <li><strong>Correct:</strong> change your name and contact details on your profile.</li>
          <li><strong>Delete:</strong> use Delete account on your profile.</li>
        </ul>
        <p>
          For anything else, contact <Contact />. You can also complain to the data protection authority where you live.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Passwords are hashed with bcrypt, login tokens expire after 24 hours and stop working as soon as an account is
          deleted, and repeated wrong passwords are blocked. Hosted copies are served over HTTPS.
        </p>
      </Section>

      <Section title="Children">
        <p>Departures isn&apos;t meant for children. If you&apos;re under 18, ask a parent or guardian before you create an account.</p>
      </Section>

      <Section title="Changes">
        <p>If this policy changes, the date at the top changes too.</p>
      </Section>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Terms" intro="These are the ground rules for having an account on Departures and booking seats with it.">
      <Section title="Your account">
        <ul className="list-disc space-y-1 pl-5">
          <li>Give your real name and an email address you can use.</li>
          <li>Keep your password to yourself. You are responsible for bookings made with your account.</li>
          <li>One account per person.</li>
        </ul>
      </Section>

      <Section title="Bookings">
        <ul className="list-disc space-y-1 pl-5">
          <li>A booking reserves seats. Departures doesn&apos;t take payment.</li>
          <li>
            If an event links to its organiser&apos;s website, anything you buy or agree to there is between you and the
            organiser, under their terms.
          </li>
          <li>You can cancel a booking until the event starts. Cancelling returns the seats.</li>
          <li>Events can be changed or removed by the admins who run them.</li>
        </ul>
      </Section>

      <Section title="Using the site fairly">
        <ul className="list-disc space-y-1 pl-5">
          <li>Don&apos;t try to get into other people&apos;s accounts or get around the site&apos;s security.</li>
          <li>Don&apos;t book seats you don&apos;t intend to use, or overload the site with automated requests.</li>
          <li>Only upload a profile photo you have the right to use, and nothing offensive or illegal.</li>
        </ul>
        <p>Accounts that break these rules may be removed.</p>
      </Section>

      <Section title="Ending your account">
        <p>
          You can delete your account at any time from your profile. What happens to your data is explained in the{' '}
          <Link to="/privacy" className="font-semibold text-signal-text underline">Privacy Policy</Link>.
        </p>
      </Section>

      <Section title="No guarantees">
        <p>
          Departures is a demonstration project, provided as it is. It may be unavailable, and event details may be
          wrong or change. As far as the law allows, the people who run it aren&apos;t liable for losses caused by using it.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If these terms change, the date at the top changes too. Questions go to <Contact />.
        </p>
      </Section>
    </LegalPage>
  );
}

export function CookiePage() {
  return (
    <LegalPage
      title="Cookie Policy"
      intro="No cookies here. Departures saves a few small things in your browser so it can keep you logged in and remember your settings."
    >
      <Section title="What's stored in your browser">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Purpose</th>
                <th scope="col">How long</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>token</code></td>
                <td>Keeps you logged in. Strictly necessary.</td>
                <td>Until you log out. It stops working after 24 hours.</td>
              </tr>
              <tr>
                <td><code>user</code></td>
                <td>Your name and photo, so the header shows them without waiting. Strictly necessary.</td>
                <td>Until you log out</td>
              </tr>
              <tr>
                <td><code>theme</code></td>
                <td>Remembers whether you chose the day or night board.</td>
                <td>Until you clear your browser data</td>
              </tr>
              <tr>
                <td><code>sound</code></td>
                <td>Remembers whether you turned button sounds off.</td>
                <td>Until you clear your browser data</td>
              </tr>
              <tr>
                <td><code>splash-seen</code></td>
                <td>Shows the opening animation in full only once per visit.</td>
                <td>Until you close the tab</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Why there's no cookie banner">
        <p>
          Consent banners are needed for cookies and similar storage that aren&apos;t essential, such as analytics and
          advertising. Departures only stores what keeps you logged in and the display choices you made yourself, and
          none of it is used to track you or shared with anyone. That kind of storage doesn&apos;t need consent, so there&apos;s
          no banner to click through.
        </p>
      </Section>

      <Section title="How to remove it">
        <p>
          Log out to remove <code>token</code> and <code>user</code>. To remove everything, clear this site&apos;s data in
          your browser settings.
        </p>
      </Section>
    </LegalPage>
  );
}
