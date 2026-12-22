import { Activity, Building2, FlaskConical, Stethoscope } from 'lucide-react';
import AuthLink from '../components/AuthLink';
import ReferralDemo from '../components/ReferralDemo';
import ThemeIcon from '../components/ThemeIcon';
import { useTheme } from '../context/ThemeContext';

const roles = [
  {
    icon: Stethoscope,
    name: 'Clinics',
    text: 'Register patients, record visits and prescriptions, and see where each referral stands.'
  },
  {
    icon: Building2,
    name: 'Hospitals',
    text: 'Review incoming referrals, book appointments and message the referring clinic about the case.'
  },
  {
    icon: FlaskConical,
    name: 'Laboratories',
    text: 'Work through requested tests and upload findings to the patient record.'
  }
];

const questions = [
  {
    q: 'Who can create an account?',
    a: 'Staff at clinics, hospitals and laboratories. You choose your role and organization when you register, and an administrator approves the account before it can open patient records.'
  },
  {
    q: 'Do patients need an account?',
    a: 'No. Sympra is used by healthcare staff. Patients are registered by the clinic or hospital treating them.'
  },
  {
    q: 'Can we attach files to a patient record?',
    a: 'Yes, small files up to 650 KB each, such as a scanned letter or a lab report.'
  },
  {
    q: 'Which languages does it support?',
    a: 'Menus and quick actions are available in English, French and Kinyarwanda. Forms are in English for now.'
  }
];

type Track = (event: string, params: Record<string, string>) => void;

function CreateAccount({ placement, track }: { placement: string; track: Track }) {
  return (
    <AuthLink
      to="/register"
      className="btn-primary"
      onClick={() => track('cta_click', { cta: 'create_account', placement })}
    >
      Create account
    </AuthLink>
  );
}

function SignIn({ placement, track }: { placement: string; track: Track }) {
  return (
    <AuthLink to="/login" className="btn-secondary" onClick={() => track('cta_click', { cta: 'sign_in', placement })}>
      Sign in
    </AuthLink>
  );
}

/** `track` is a prop so the build can prerender this page without loading Firebase. */
export default function Landing({ track }: { track: Track }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-wrap">
          <a href="#top" className="brand">
            <span className="brand-mark">
              <Activity size={20} />
            </span>
            Sympra
          </a>
          <nav aria-label="Main">
            <a href="#how-it-works">How it works</a>
            <a href="#who-its-for">Who it's for</a>
            <a href="#questions">Questions</a>
          </nav>
          <button
            type="button"
            className="icon-button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <ThemeIcon />
          </button>
          <SignIn placement="nav" track={track} />
        </div>
      </header>

      <main id="top">
        <section className="landing-wrap hero">
          <div className="hero-copy">
            <h1>
              Every referral, from{' '}
              <span className="hero-route">
                sent to seen.
                <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 14H118l9-9 13 17 11-14 6 6H298" />
                </svg>
              </span>
            </h1>
            <p>
              Sympra connects clinics, hospitals and laboratories, so each patient referral has a status, an
              appointment and an answer.
            </p>
            <div className="hero-actions">
              <CreateAccount placement="hero" track={track} />
              <SignIn placement="hero" track={track} />
            </div>
          </div>
          <div className="hero-frame">
            <div className="hero-picture">
              {(['light', 'dark'] as const).map((mode) => (
                <img
                  key={mode}
                  className={`hero-art only-${mode}`}
                  src={`/doctor-${mode}.webp`}
                  width="850"
                  height="665"
                  alt="Illustration of a smiling clinician holding a patient clipboard"
                  fetchPriority="high"
                />
              ))}
            </div>
            <div className="hero-card" aria-hidden="true">
              <strong>Cardiology referral</strong>
              <span className="hero-card-status">
                <span className="status pending">Pending</span>
                <span className="status accepted">Accepted</span>
              </span>
              <small>Thursday, 10:00 AM</small>
            </div>
          </div>
        </section>

        <section className="landing-wrap product">
          <h2>Start the day knowing what needs an answer</h2>
          <p>Referral status, recent cases and upcoming appointments share one dashboard.</p>
          {(['light', 'dark'] as const).map((mode) => (
            <img
              key={mode}
              className={`product-shot only-${mode}`}
              src={`/dashboard-${mode}.webp`}
              width="1440"
              height="900"
              loading="lazy"
              alt="Sympra dashboard with sample data: totals, referral status, recent referrals and quick actions"
            />
          ))}
        </section>

        <section className="flow" id="how-it-works">
          <div className="landing-wrap">
            <h2>Three moments, one shared record</h2>
            <p>Try it: move this sample referral from the clinic to treated.</p>
            <ReferralDemo track={track} />
          </div>
        </section>

        <section className="landing-wrap roles" id="who-its-for">
          <h2>Made for each team's part of the work</h2>
          <dl>
            {roles.map(({ icon: Icon, name, text }) => (
              <div key={name}>
                <dt>
                  <Icon size={22} aria-hidden="true" />
                  {name}
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="landing-wrap questions" id="questions">
          <h2>Questions before you start</h2>
          {questions.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>

        <section className="landing-wrap closing">
          <h2>Send your next referral with Sympra</h2>
          <CreateAccount placement="closing" track={track} />
        </section>
      </main>

      <footer className="landing-wrap landing-footer">
        <span>Sympra Healthcare</span>
        <button type="button" onClick={() => window.dispatchEvent(new Event('sympra:open-consent'))}>
          Cookie settings
        </button>
      </footer>
    </div>
  );
}
