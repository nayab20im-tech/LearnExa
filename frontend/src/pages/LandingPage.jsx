import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaArrowRight,
  FaBars,
  FaChartLine,
  FaCheck,
  FaGraduationCap,
  FaKey,
  FaMagic,
  FaShieldAlt,
  FaTimes,
  FaTrophy,
  FaUserShield
} from 'react-icons/fa';
import LogoIcon from '../components/LogoIcon';
import '../styles/LandingPage.css';
import '../styles/LandingExperience.css';
import '../styles/CleverInspiredLanding.css';

const photos = {
  students: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1800&q=85',
  classroom: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1600&q=85',
  educator: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1600&q=85'
};

function Brand() {
  return (
    <div className="lx-brand-lockup le-brand">
      <span className="lx-brand-mark"><LogoIcon size={29} /></span>
      <span>
        <strong>LearnExa</strong>
        <small>LEARN · EXPLORE · EXCEL</small>
      </span>
    </div>
  );
}

function OrbitArtwork() {
  return (
    <div className="le-orbit-art" aria-hidden="true">
      <div className="le-orbit-halo" />
      <svg viewBox="0 0 560 430" role="presentation">
        <defs>
          <linearGradient id="leOrbitStroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2f6fc3" />
            <stop offset="100%" stopColor="#35b7ad" />
          </linearGradient>
        </defs>
        <ellipse className="le-orbit-line le-orbit-line-one" cx="280" cy="215" rx="225" ry="92" />
        <ellipse className="le-orbit-line le-orbit-line-two" cx="280" cy="215" rx="190" ry="135" transform="rotate(-28 280 215)" />
        <ellipse className="le-orbit-line le-orbit-line-three" cx="280" cy="215" rx="145" ry="178" transform="rotate(36 280 215)" />
        <circle className="le-orbit-node node-one" cx="61" cy="204" r="5" />
        <circle className="le-orbit-node node-two" cx="475" cy="140" r="6" />
        <circle className="le-orbit-node node-three" cx="367" cy="384" r="5" />
        <circle className="le-orbit-node node-four" cx="214" cy="46" r="4" />
        <circle className="le-orbit-node node-five" cx="508" cy="274" r="4" />
      </svg>
      <div className="le-orbit-center">
        <span><LogoIcon size={43} /></span>
        <strong>LearnExa</strong>
        <small>One connected learning space</small>
      </div>
      <div className="le-orbit-tag tag-student"><FaGraduationCap /><span>Students</span></div>
      <div className="le-orbit-tag tag-teacher"><FaUserShield /><span>Educators</span></div>
      <div className="le-orbit-tag tag-progress"><FaChartLine /><span>Progress</span></div>
    </div>
  );
}

function ProgressArtwork() {
  return (
    <div className="le-progress-art" aria-label="Illustration of learning progress">
      <div className="le-progress-art-top">
        <span className="le-progress-dot" />
        <span>Learning overview</span>
        <small>THIS TERM</small>
      </div>
      <div className="le-progress-main">
        <div className="le-progress-score">
          <span>Average score</span>
          <strong>86%</strong>
          <small><FaChartLine /> Progress is moving up</small>
        </div>
        <div className="le-progress-ring"><span>+12%</span></div>
      </div>
      <div className="le-progress-bars">
        {[44, 57, 50, 68, 62, 82, 74, 94].map((height, index) => (
          <i key={index} style={{ '--le-bar-height': `${height}%`, '--le-bar-delay': `${index * 70}ms` }} />
        ))}
      </div>
      <div className="le-progress-legend">
        <span><i /> Assessment results</span>
        <span><i /> Learning trend</span>
      </div>
      <div className="le-progress-note"><FaCheck /> Feedback ready to review</div>
    </div>
  );
}

function Reveal({ children, className = '' }) {
  return <div className={`le-reveal ${className}`}>{children}</div>;
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const openLogin = (role = 'Student') => {
    setMenuOpen(false);
    navigate('/login', { state: { role } });
  };

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const items = document.querySelectorAll('.le-reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -55px 0px' });

    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lx-landing le-home">
      <header className="le-header">
        <div className="le-header-inner">
          <a className="le-logo-link" href="#top" aria-label="LearnExa home" onClick={closeMenu}>
            <Brand />
          </a>

          <nav className={`le-nav ${menuOpen ? 'is-open' : ''}`} id="le-primary-navigation" aria-label="Main navigation">
            <a href="#platform" onClick={closeMenu}>Platform</a>
            <a href="#how-it-works" onClick={closeMenu}>How it works</a>
            <a href="#workspaces" onClick={closeMenu}>Workspaces</a>
          </nav>

          <div className="le-header-actions">
            <button className="le-login-link" onClick={() => openLogin('Student')}>Log in</button>
            <button className="le-join-code-cta" onClick={() => navigate('/join')}><FaKey /> Join with code</button>
            <button className="le-header-button" onClick={() => navigate('/register')}>Get started <FaArrowRight /></button>
            <button
              className="le-menu-button"
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="le-primary-navigation"
            >
              {menuOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>
      </header>

      <button
        type="button"
        className="le-join-floating"
        onClick={() => navigate('/join')}
        aria-label="Join a quiz with an access code without logging in"
      >
        <span className="le-join-floating-icon"><FaKey /></span>
        <span className="le-join-floating-copy">
          <strong>Join a quiz</strong>
          <small>Have an access code?</small>
        </span>
        <FaArrowRight className="le-join-floating-arrow" />
      </button>

      <main id="top">
        <section className="le-hero">
          <div className="le-hero-backdrop" aria-hidden="true">
            <span className="le-hero-blob blob-a" />
            <span className="le-hero-blob blob-b" />
            <span className="le-hero-grid-pattern" />
          </div>

          <div className="le-hero-inner">
            <div className="le-hero-copy">
              <span className="le-eyebrow"><FaMagic /> A smarter way to learn and assess</span>
              <h1>Make every assessment a step towards <em>better learning.</em></h1>
              <p>
                Create meaningful quizzes, run secure assessments, and turn results into clear learning progress — all in one connected space.
              </p>
              <div className="le-hero-actions">
                <button className="le-primary-button" onClick={() => openLogin('Student')}>
                  Log in as a student <FaArrowRight />
                </button>
                <button className="le-primary-button le-join-primary-button" onClick={() => navigate('/join')}>
                  <FaKey /> Join a quiz with code <FaArrowRight />
                </button>
                <a className="le-text-button" href="#platform">Explore LearnExa <span><FaArrowRight /></span></a>
              </div>

              <div className="le-entry-cards">
                <button onClick={() => openLogin('Student')}>
                  <span className="le-entry-icon student"><FaGraduationCap /></span>
                  <span><small>For learners</small><strong>Student workspace</strong></span>
                  <FaArrowRight className="le-entry-arrow" />
                </button>
                <button onClick={() => openLogin('Teacher')}>
                  <span className="le-entry-icon educator"><FaUserShield /></span>
                  <span><small>For educators</small><strong>Teaching workspace</strong></span>
                  <FaArrowRight className="le-entry-arrow" />
                </button>
                <button className="le-entry-join" onClick={() => navigate('/join')}>
                  <span className="le-entry-icon join"><FaKey /></span>
                  <span><small>Have an access code?</small><strong>Join an assessment</strong></span>
                  <FaArrowRight className="le-entry-arrow" />
                </button>
              </div>
            </div>

            <div className="le-hero-visual">
              <div className="le-hero-photo-frame">
                <img src={photos.students} alt="University students learning together in a lecture hall" fetchPriority="high" />
                <span className="le-photo-grain" />
              </div>
              <span className="le-photo-shape shape-blue" />
              <span className="le-photo-shape shape-mint" />
              <div className="le-floating-card le-feedback-card">
                <span className="le-floating-icon"><FaCheck /></span>
                <span><small>Assessment complete</small><strong>Feedback is ready</strong></span>
              </div>
              <div className="le-floating-card le-insight-card">
                <span className="le-insight-icon"><FaChartLine /></span>
                <span><small>Learning progress</small><strong>Moving forward</strong></span>
                <i className="le-mini-sparkline" />
              </div>
              <span className="le-image-caption">Learn · Explore · Excel</span>
            </div>
          </div>
          <a className="le-scroll-cue" href="#platform"><span /> Discover LearnExa</a>
        </section>

        <section className="le-about" id="platform">
          <div className="le-about-inner">
            <Reveal className="le-about-copy">
              <span className="le-section-kicker">A connected learning experience</span>
              <h2>What is <em>LearnExa?</em></h2>
              <p>
                LearnExa brings students, educators, and administrators into one assessment environment. From creating a quiz to understanding its results, every step is designed to feel clear and connected.
              </p>
              <div className="le-about-benefits">
                <span><FaCheck /> One organised workspace</span>
                <span><FaCheck /> Clear feedback and progress</span>
                <span><FaCheck /> Tools for every role</span>
              </div>
            </Reveal>
            <Reveal className="le-about-art">
              <OrbitArtwork />
            </Reveal>
          </div>
        </section>

        <section className="le-stories" id="how-it-works">
          <article className="le-story-row">
            <Reveal className="le-story-visual photo-visual">
              <span className="le-story-shape story-shape-mint" />
              <span className="le-story-shape story-shape-coral" />
              <div className="le-story-photo">
                <img src={photos.classroom} alt="Students taking part in a classroom lesson" loading="lazy" />
              </div>
              <span className="le-story-sticker"><FaMagic /> AI-assisted creation</span>
            </Reveal>
            <Reveal className="le-story-copy">
              <span className="le-section-kicker">Create with confidence</span>
              <h2>Build better assessments, without the busywork.</h2>
              <p>
                Create quizzes manually or start with an AI-assisted draft. Shape questions, marks, options, and timing before sharing with your class.
              </p>
              <a href="/login" onClick={(event) => { event.preventDefault(); openLogin('Teacher'); }}>
                Explore educator tools <span><FaArrowRight /></span>
              </a>
            </Reveal>
          </article>

          <article className="le-story-row reverse">
            <Reveal className="le-story-visual photo-visual">
              <span className="le-story-shape story-shape-blue" />
              <span className="le-story-shape story-shape-yellow" />
              <div className="le-story-photo teacher-photo">
                <img src={photos.educator} alt="University students collaborating on coursework in a library" loading="lazy" />
              </div>
              <span className="le-story-sticker secure-sticker"><FaShieldAlt /> Secure by design</span>
            </Reveal>
            <Reveal className="le-story-copy">
              <span className="le-section-kicker">Run with confidence</span>
              <h2>A focused assessment experience for every learner.</h2>
              <p>
                Access controls, timed attempts, autosave, and live monitoring help keep assessments organised while students stay focused on their work.
              </p>
              <a href="/login" onClick={(event) => { event.preventDefault(); openLogin('Student'); }}>
                Explore student experience <span><FaArrowRight /></span>
              </a>
            </Reveal>
          </article>

          <article className="le-story-row">
            <Reveal className="le-story-visual progress-visual">
              <span className="le-progress-shape progress-shape-one" />
              <span className="le-progress-shape progress-shape-two" />
              <ProgressArtwork />
              <span className="le-progress-orbit" />
            </Reveal>
            <Reveal className="le-story-copy">
              <span className="le-section-kicker">Improve with insight</span>
              <h2>Make progress visible, and the next step clear.</h2>
              <p>
                Results, personal feedback, class insights, and leaderboard updates help learners understand where they are and what to work on next.
              </p>
              <a href="/login" onClick={(event) => { event.preventDefault(); openLogin('Student'); }}>
                Explore learning insights <span><FaArrowRight /></span>
              </a>
            </Reveal>
          </article>
        </section>

        <section className="le-platform-band" id="workspaces">
          <Reveal className="le-platform-band-inner">
            <div>
              <span className="le-section-kicker">One platform, three perspectives</span>
              <h2>Everything in sync. Everyone moving forward.</h2>
              <p>Purposeful workspaces give students, educators, and administrators the tools they need — without the clutter.</p>
            </div>
            <div className="le-workspace-icons">
              <span><FaGraduationCap /><small>Students</small></span>
              <span><FaUserShield /><small>Educators</small></span>
              <span><FaTrophy /><small>Admins</small></span>
            </div>
          </Reveal>
        </section>

        <section className="le-final-cta">
          <div className="le-cta-orbit" aria-hidden="true"><i /><i /><i /></div>
          <Reveal className="le-final-copy">
            <span className="le-section-kicker">Ready when you are</span>
            <h2>Connect every assessment to a better learning journey.</h2>
            <p>Start with your student workspace or build a teaching space for your class.</p>
          </Reveal>
          <Reveal className="le-final-actions">
            <button className="le-cta-light" onClick={() => openLogin('Student')}>Log in as a student <FaArrowRight /></button>
            <button className="le-cta-outline" onClick={() => navigate('/register')}>Create an account</button>
          </Reveal>
        </section>
      </main>

      <footer className="le-footer">
        <div className="le-footer-main">
          <div className="le-footer-brand">
            <Brand />
            <p>A clearer way to create, deliver, and learn from assessments.</p>
          </div>
          <div className="le-footer-column">
            <strong>Explore</strong>
            <a href="#platform">About LearnExa</a>
            <a href="#how-it-works">How it works</a>
            <a href="#workspaces">Workspaces</a>
          </div>
          <div className="le-footer-column">
            <strong>Get started</strong>
            <button onClick={() => openLogin('Student')}>Student login</button>
            <button onClick={() => openLogin('Teacher')}>Educator login</button>
            <button onClick={() => navigate('/register')}>Create account</button>
          </div>
        </div>
        <div className="le-footer-bottom">
          <span>© {new Date().getFullYear()} LearnExa. All rights reserved.</span>
          <span>Built for better learning outcomes.</span>
        </div>
      </footer>
    </div>
  );
}
