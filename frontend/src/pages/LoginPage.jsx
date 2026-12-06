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
    <svg className="learnexa-companion" viewBox="0 0 360 340" role="img" aria-label="LearnExa animated learning companion illustration">
      <defs>
        <linearGradient id="lxBotShell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#d9e8f7" />
          <stop offset="100%" stopColor="#86a9d0" />
        </linearGradient>
        <linearGradient id="lxBotFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#142b49" />
          <stop offset="100%" stopColor="#071321" />
        </linearGradient>
        <linearGradient id="lxBotBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#67d8ee" />
          <stop offset="100%" stopColor="#2b78d0" />
        </linearGradient>
        <filter id="lxBotGlow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="lxBotShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      <ellipse cx="178" cy="302" rx="91" ry="13" fill="#07111c" opacity=".65" filter="url(#lxBotShadow)" />
      <g className="companion-orbits" fill="none" strokeLinecap="round">
        <ellipse cx="176" cy="180" rx="151" ry="76" stroke="#55b9e7" strokeOpacity=".24" strokeWidth="1.4" strokeDasharray="3 9" transform="rotate(-17 176 180)" />
        <ellipse cx="176" cy="180" rx="124" ry="104" stroke="#8ce6df" strokeOpacity=".2" strokeWidth="1.2" strokeDasharray="2 10" transform="rotate(28 176 180)" />
      </g>
      <g className="companion-sparks" filter="url(#lxBotGlow)">
        <circle cx="48" cy="107" r="4" fill="#70e5ef" />
        <circle cx="300" cy="108" r="3.5" fill="#7fe8d6" />
        <circle cx="281" cy="257" r="4" fill="#7ab8ff" />
        <path d="M75 55v14m-7-7h14" stroke="#a5eaf0" strokeWidth="2" strokeLinecap="round" />
        <path d="M310 192v12m-6-6h12" stroke="#8fe4d8" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g className="companion-book">
        <path d="M252 196c17-11 35-11 54-3v58c-19-8-37-8-54 3z" fill="#174477" stroke="#78cde6" strokeWidth="2" />
        <path d="M252 196c-16-10-34-10-50-2v58c16-8 34-8 50 2z" fill="#f4f8ff" stroke="#8fc4e7" strokeWidth="2" />
        <path d="M252 197v58" stroke="#4d88b7" strokeWidth="2" />
        <path d="M210 207c12-5 23-4 34 2m-34 8c12-5 23-4 34 2m17-12c12-5 23-4 34 2m-34 8c12-5 23-4 34 2" fill="none" stroke="#78a8d0" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      </g>

      <g className="companion-body">
        <path d="M111 213c-15 5-23 19-20 37l8 42c2 9 10 15 19 13l20-5-6-84z" fill="#17395e" stroke="#4e9ad0" strokeWidth="3" />
        <path d="M229 213c15 5 23 19 20 37l-8 42c-2 9-10 15-19 13l-20-5 6-84z" fill="#17395e" stroke="#4e9ad0" strokeWidth="3" />
        <path d="M124 242c-3 26 2 44 17 56h72c15-12 20-30 17-56l-14-42h-78z" fill="url(#lxBotShell)" stroke="#8bb4d8" strokeWidth="3" />
        <path d="M141 270c22 10 51 10 73 0" fill="none" stroke="#8ba6c4" strokeWidth="3" strokeLinecap="round" />
        <circle cx="177" cy="243" r="24" fill="#123c6c" stroke="#4ebbe0" strokeWidth="3" />
        <path d="M164 244l9-9 9 9-9 9z" fill="#b9f5ef" />
        <path d="M135 293c-2 10 3 17 13 18h21v-15l-8-11zM199 296v15h21c10-1 15-8 13-18l-26-8z" fill="#d4e4f4" stroke="#7ea8ce" strokeWidth="3" />
        <path d="M144 307h24m31 0h24" stroke="#4e8bb8" strokeWidth="3" strokeLinecap="round" />
      </g>

      <g className="companion-head">
        <path d="M173 51v-20c0-8 6-14 14-14 7 0 12 5 12 12v11" fill="none" stroke="#dbeafa" strokeWidth="7" strokeLinecap="round" />
        <circle cx="199" cy="28" r="7" fill="#71e7de" filter="url(#lxBotGlow)" />
        <path d="M96 104c0-31 25-56 56-56h51c31 0 56 25 56 56v70c0 38-26 65-63 65h-39c-35 0-61-27-61-65z" fill="url(#lxBotShell)" stroke="#f7fbff" strokeWidth="4" />
        <path d="M87 112c-15-1-23 9-23 24v16c0 15 8 25 23 24zm180 0c15-1 23 9 23 24v16c0 15-8 25-23 24z" fill="#6f9bc5" stroke="#b6d5ed" strokeWidth="4" />
        <rect x="107" y="91" width="143" height="113" rx="34" fill="url(#lxBotFace)" stroke="#7cadd7" strokeWidth="4" />
        <g className="companion-eyes" filter="url(#lxBotGlow)" fill="#7ce9f0">
          <path d="M140 139c0-10 7-18 16-18s16 8 16 18c0 7-7 12-16 12s-16-5-16-12z" />
          <path d="M187 139c0-10 7-18 16-18s16 8 16 18c0 7-7 12-16 12s-16-5-16-12z" />
        </g>
        <path d="M158 166c11 11 27 11 38 0" fill="none" stroke="#80e9e3" strokeWidth="4" strokeLinecap="round" filter="url(#lxBotGlow)" />
        <path d="M121 83c14-21 37-32 64-32 25 0 47 9 62 28" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
      </g>

      <g className="companion-cap">
        <path d="M103 58l75-35 83 37-81 36z" fill="#1d4d82" stroke="#7dbbdf" strokeWidth="3" />
        <path d="M126 66v24c31 17 67 17 98 0V67l-46 20z" fill="#17365d" stroke="#6e9fc8" strokeWidth="2" />
        <path d="M260 60v38" stroke="#ffd37d" strokeWidth="3" strokeLinecap="round" />
        <circle cx="260" cy="101" r="6" fill="#ffd37d" />
      </g>
    </svg>
  );
}

export default function LoginPage({ onAuthenticated }) {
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
        <section className="login-mascot-panel" aria-label="LearnExa learning companion">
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
