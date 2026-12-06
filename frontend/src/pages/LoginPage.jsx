import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import {
  FaArrowLeft,
  FaArrowRight,
  FaEye,
  FaEyeSlash,
  FaGoogle,
  FaUserCircle
} from 'react-icons/fa';
import api, { getApiErrorMessage, getGoogleAuthUrl } from '../api/client';
import LogoIcon from '../components/LogoIcon';
import '../styles/Auth.css';
import '../styles/LoginExperience.css';
import '../styles/LoginReference.css';

function LearningCompanion() {
  return (
    <svg className="learnexa-companion" viewBox="0 0 360 340" role="img" aria-label="LearnExa friendly learning robot">
      <defs>
        <linearGradient id="leShell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#b9cde2" />
        </linearGradient>
        <linearGradient id="leFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#182c43" />
          <stop offset="100%" stopColor="#07111d" />
        </linearGradient>
        <linearGradient id="leBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8de9ef" />
          <stop offset="100%" stopColor="#3d91db" />
        </linearGradient>
        <filter id="leEyeGlow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="leSoftShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      <ellipse cx="180" cy="303" rx="82" ry="11" fill="#000" opacity=".55" filter="url(#leSoftShadow)" />

      <g className="companion-orbit-lines" fill="none" strokeLinecap="round">
        <ellipse cx="180" cy="180" rx="143" ry="64" stroke="#57b9df" strokeOpacity=".28" strokeWidth="1.3" strokeDasharray="3 9" transform="rotate(-16 180 180)" />
        <ellipse cx="180" cy="180" rx="119" ry="94" stroke="#70d6cd" strokeOpacity=".18" strokeWidth="1.2" strokeDasharray="2 10" transform="rotate(28 180 180)" />
      </g>

      <g className="companion-sparkles" filter="url(#leEyeGlow)">
        <circle cx="54" cy="115" r="3.5" fill="#77d9e9" />
        <circle cx="301" cy="132" r="3" fill="#79e1d2" />
        <circle cx="279" cy="264" r="3.5" fill="#77b8f3" />
        <path d="M76 62v12m-6-6h12M297 213v10m-5-5h10" stroke="#9de9e5" strokeWidth="1.7" strokeLinecap="round" />
      </g>

      <g className="companion-body">
        <path d="M121 236c-19 3-31 18-31 39v22c0 7 6 12 13 11l24-5 9-53z" fill="#18395e" stroke="#6b9dc8" strokeWidth="3" />
        <path d="M239 236c19 3 31 18 31 39v22c0 7-6 12-13 11l-24-5-9-53z" fill="#18395e" stroke="#6b9dc8" strokeWidth="3" />
        <path d="M122 230c7-17 25-27 58-27s51 10 58 27l13 63c2 9-5 17-14 17H123c-9 0-16-8-14-17z" fill="url(#leShell)" stroke="#f6fbff" strokeWidth="4" />
        <path d="M144 244c21 9 51 9 72 0" fill="none" stroke="#9bb5cf" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="158" y="236" width="44" height="35" rx="12" fill="#153e69" stroke="#5cb5d3" strokeWidth="2" />
        <path d="M169 254l10-9 10 9-10 9z" fill="#c5f7f0" />
        <path d="M139 307h27m28 0h27" stroke="#4b83b7" strokeWidth="4" strokeLinecap="round" />
      </g>

      <g className="companion-head">
        <path d="M178 61V40c0-9 6-15 14-15s14 6 14 15v4" fill="none" stroke="#c9d9e9" strokeWidth="6" strokeLinecap="round" />
        <circle cx="206" cy="39" r="7" fill="#81e8e0" filter="url(#leEyeGlow)" />
        <path d="M110 117c0-33 26-59 59-59h23c33 0 59 26 59 59v55c0 40-27 68-68 68h-5c-41 0-68-28-68-68z" fill="url(#leShell)" stroke="#f8fbff" strokeWidth="4" />
        <rect x="122" y="105" width="116" height="106" rx="35" fill="url(#leFace)" stroke="#86aecd" strokeWidth="3" />
        <rect x="97" y="133" width="18" height="45" rx="8" fill="#6f9fc9" stroke="#c4d9ec" strokeWidth="3" />
        <rect x="245" y="133" width="18" height="45" rx="8" fill="#6f9fc9" stroke="#c4d9ec" strokeWidth="3" />
        <path d="M132 91c13-13 30-19 49-19s36 6 49 19" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />

        <g className="companion-eye-set">
          <ellipse cx="154" cy="151" rx="17" ry="21" fill="#eaf8ff" />
          <ellipse cx="206" cy="151" rx="17" ry="21" fill="#eaf8ff" />
          <g className="companion-gaze" filter="url(#leEyeGlow)">
            <circle cx="154" cy="153" r="10" fill="url(#leBlue)" />
            <circle cx="206" cy="153" r="10" fill="url(#leBlue)" />
            <circle cx="154" cy="153" r="5" fill="#10263d" />
            <circle cx="206" cy="153" r="5" fill="#10263d" />
            <circle cx="151" cy="149" r="2.3" fill="#fff" />
            <circle cx="203" cy="149" r="2.3" fill="#fff" />
          </g>
        </g>

        <path d="M165 181c8 8 22 8 30 0" fill="none" stroke="#82e6de" strokeWidth="3.5" strokeLinecap="round" filter="url(#leEyeGlow)" />
        <circle cx="137" cy="176" r="4" fill="#73c8df" opacity=".45" />
        <circle cx="223" cy="176" r="4" fill="#73c8df" opacity=".45" />
      </g>

      <g className="companion-book" transform="translate(0 1)">
        <path d="M249 220c15-9 31-9 46-2v42c-15-7-31-7-46 2z" fill="#1b4979" stroke="#6ac3dc" strokeWidth="2" />
        <path d="M249 220c-15-9-31-9-46-2v42c15-7 31-7 46 2z" fill="#edf6ff" stroke="#a2c5e3" strokeWidth="2" />
        <path d="M249 220v42" stroke="#77a9d0" strokeWidth="2" />
        <path d="M210 230l29 0m-29 7l29 0m14-7l29 0m-29 7l29 0" stroke="#8db3d5" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function LoginPage({ onAuthenticated }) {
  const handleMascotPointer = (event) => {
    if (event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const vertical = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    const clamp = (value) => Math.max(-1, Math.min(1, value));
    event.currentTarget.style.setProperty('--gaze-x', (clamp(horizontal) * 8) + 'px');
    event.currentTarget.style.setProperty('--gaze-y', (clamp(vertical) * 5) + 'px');
    event.currentTarget.style.setProperty('--gaze-rotate', (clamp(horizontal) * 2) + 'deg');
  };

  const resetMascotPointer = (event) => {
    event.currentTarget.style.setProperty('--gaze-x', '0px');
    event.currentTarget.style.setProperty('--gaze-y', '0px');
    event.currentTarget.style.setProperty('--gaze-rotate', '0deg');
  };
  const [email, setEmail] = useState(() => localStorage.getItem('rememberedEmail') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('rememberedEmail')));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const selectedRole = location.state?.role || 'Student';

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', { email, password });
      if (data.success) {
        if (data.token) localStorage.setItem('token', data.token);
        if (rememberMe) localStorage.setItem('rememberedEmail', email);
        else localStorage.removeItem('rememberedEmail');
        onAuthenticated(data.user);
        navigate('/dashboard', { replace: true });
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Sign in failed. Check your email and password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => window.location.assign(getGoogleAuthUrl());

  return (
    <main className="auth-page auth-login-page login-reference-page">
      <div className="login-reference-shell">
        <section className="login-mascot-panel" aria-label="LearnExa learning companion" onPointerMove={handleMascotPointer} onPointerLeave={resetMascotPointer}>
          <div className="login-mascot-glow glow-top" />
          <div className="login-mascot-glow glow-bottom" />
          <a className="login-reference-brand" href="/" aria-label="LearnExa home">
            <span className="login-reference-logo"><LogoIcon size={27} /></span>
            <span><strong>LearnExa</strong><small>LEARN · EXPLORE · EXCEL</small></span>
          </a>

          <div className="login-mascot-stage">
            <div className="login-mascot-halo" />
            <LearningCompanion />
          </div>

          <div className="login-mascot-copy">
            <span className="login-mascot-kicker">YOUR LEARNING COMPANION</span>
            <h1>Every great idea<br />starts with a <em>first step.</em></h1>
            <p>Sign in, pick up where you left off, and keep moving forward.</p>
          </div>

          <div className="login-mascot-footer">
            <span><i /> Learning space online</span>
            <span>01 / 03</span>
          </div>
        </section>

        <section className="login-form-panel" aria-label="Sign in">
          <button className="login-home-link" type="button" onClick={() => navigate('/')}>
            <FaArrowLeft /> Back to home
          </button>

          <div className="login-form-content">
            <div className="login-user-emblem"><FaUserCircle /></div>
            <div className="login-form-heading">
              <span className="login-role-label">{selectedRole} account</span>
              <h2>Welcome back!</h2>
              <p>Enter your login details to continue.</p>
            </div>

            {error && <Alert variant="danger" className="login-reference-error">{error}</Alert>}

            <Form onSubmit={handleLogin} className="login-reference-form">
              <Form.Group className="login-reference-field">
                <Form.Label htmlFor="login-email">Email</Form.Label>
                <Form.Control
                  id="login-email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  autoFocus
                />
              </Form.Group>

              <Form.Group className="login-reference-field">
                <Form.Label htmlFor="login-password">Password</Form.Label>
                <div className="login-reference-password">
                  <Form.Control
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-reference-eye"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </Form.Group>

              <div className="login-reference-options">
                <label>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  Remember email
                </label>
                <span>Secure sign-in</span>
              </div>

              <Button type="submit" className="login-reference-submit" disabled={loading}>
                {loading ? (
                  <><Spinner animation="border" size="sm" /> Signing in...</>
                ) : (
                  <>Log in <FaArrowRight /></>
                )}
              </Button>
            </Form>

            <div className="login-reference-divider"><span>or continue with</span></div>

            <Button type="button" className="login-reference-google" onClick={handleGoogleLogin} disabled={loading}>
              <FaGoogle /> Continue with Google
            </Button>

            <p className="login-reference-signup">
              Don't have an account?
              <button type="button" onClick={() => navigate('/register')}>Sign up</button>
            </p>
          </div>

          <div className="login-reference-bottom">
            <span><i /> Protected learning workspace</span>
            <span>© {new Date().getFullYear()} LearnExa</span>
          </div>
        </section>
      </div>
    </main>
  );
}
