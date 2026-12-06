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
    <svg className="learnexa-companion" viewBox="0 0 360 320" role="img" aria-label="LearnExa learning robot wearing a graduation cap and holding an open book">
      <defs>
        <linearGradient id="lrRobotShell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd6e3" />
        </linearGradient>
        <linearGradient id="lrRobotEye" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9fbff" />
          <stop offset="100%" stopColor="#66c8e5" />
        </linearGradient>
        <linearGradient id="lrBookCover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#327bc0" />
          <stop offset="100%" stopColor="#153b68" />
        </linearGradient>
        <filter id="lrRobotGlow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="5" result="glow" />
          <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="lrRobotShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <ellipse cx="180" cy="274" rx="84" ry="12" fill="#000" opacity=".72" filter="url(#lrRobotShadow)" />

      <g className="robot-halo" fill="none">
        <ellipse cx="180" cy="166" rx="142" ry="72" stroke="#54a9e8" strokeOpacity=".22" strokeWidth="1.4" strokeDasharray="2 9" transform="rotate(-14 180 166)" />
        <ellipse cx="180" cy="166" rx="115" ry="94" stroke="#76d8d1" strokeOpacity=".16" strokeWidth="1.2" strokeDasharray="2 11" transform="rotate(28 180 166)" />
      </g>

      <g className="robot-sparkles" filter="url(#lrRobotGlow)">
        <circle cx="52" cy="139" r="3.5" fill="#84dafa" />
        <circle cx="305" cy="120" r="3" fill="#8be7dd" />
        <circle cx="282" cy="238" r="3" fill="#7ab9f4" />
        <path d="M76 64v13m-6.5-6.5h13M294 204v12m-6-6h12" stroke="#a6eff0" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      <g className="robot-head">
        <path d="M120 92h120l34 30v72l-34 32H120l-35-32v-72z"
          fill="url(#lrRobotShell)" stroke="#f6f8fb" strokeWidth="5" strokeLinejoin="round" />
        <path d="M126 106h108l24 22v61l-24 22H126l-24-22v-61z"
          fill="#070a0f" stroke="#202d3d" strokeWidth="2.5" strokeLinejoin="round" />

        <path d="M84 132h-13v52h13" fill="#dce5ee" stroke="#f9fbff" strokeWidth="3" strokeLinejoin="round" />
        <path d="M276 132h13v52h-13" fill="#dce5ee" stroke="#f9fbff" strokeWidth="3" strokeLinejoin="round" />
        <path d="M75 142h-5v32h5m215-32h5v32h-5" fill="none" stroke="#81c7e8" strokeWidth="2.5" />

        <g className="robot-eye-set">
          <rect x="128" y="135" width="47" height="46" rx="13" fill="#eaf7ff" />
          <rect x="185" y="135" width="47" height="46" rx="13" fill="#eaf7ff" />
          <g className="companion-gaze" filter="url(#lrRobotGlow)">
            <circle cx="151" cy="158" r="13" fill="url(#lrRobotEye)" />
            <circle cx="208" cy="158" r="13" fill="url(#lrRobotEye)" />
            <circle cx="151" cy="158" r="6.5" fill="#142941" />
            <circle cx="208" cy="158" r="6.5" fill="#142941" />
            <circle cx="147" cy="153" r="3" fill="#fff" />
            <circle cx="204" cy="153" r="3" fill="#fff" />
          </g>
        </g>

        <path className="robot-smile" d="M164 190q16 13 32 0" fill="none" stroke="#8de6e4" strokeWidth="3.5" strokeLinecap="round" filter="url(#lrRobotGlow)" />
        <path d="M118 102h124" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".82" />
      </g>

      <g className="robot-graduation-cap">
        <path d="M91 76l88-42 89 42-89 38z" fill="#173d6b" stroke="#7dc9e8" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M124 88v21c34 20 79 20 111 0V88l-55 23z" fill="#0d2544" stroke="#548cb9" strokeWidth="2" />
        <path d="M268 78v42" stroke="#f4c875" strokeWidth="3" strokeLinecap="round" />
        <circle cx="268" cy="123" r="4.5" fill="#f4c875" />
        <path d="M268 123l7 13" stroke="#f4c875" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M275 136l-3 7m3-7 4 7m-4-7v9" stroke="#f4c875" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g className="robot-open-book">
        <path d="M118 224c19-10 40-10 61 1v43c-20-11-42-11-61-1z" fill="#f6fbff" stroke="#83bde1" strokeWidth="2.5" />
        <path d="M179 225c20-11 41-11 62-1v43c-21-10-42-10-62 1z" fill="url(#lrBookCover)" stroke="#6dc6dd" strokeWidth="2.5" />
        <path d="M179 225v43" stroke="#7ca9ce" strokeWidth="2" />
        <path d="M127 235c13-5 26-4 39 2m-39 7c13-5 26-4 39 2m-39 7c13-5 26-4 39 2" fill="none" stroke="#8eacc8" strokeWidth="2" strokeLinecap="round" />
        <path d="M188 237c13-5 26-5 39 0m-39 8c13-5 26-5 39 0m-39 8c13-5 26-5 39 0" fill="none" stroke="#b6e6f0" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M118 224l-8-4v42l8 6m123-44 8-4v42l-8 6" fill="#173d6b" stroke="#6aa8d3" strokeWidth="2" strokeLinejoin="round" />
        <path d="M177 270v7" stroke="#e8bd71" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function LoginPage({ onAuthenticated }) {
  const handleMascotPointer = (event) => {
    if (event.pointerType === 'touch') return;
    const mascot = event.currentTarget.querySelector('.login-mascot-panel');
    if (!mascot) return;
    const bounds = mascot.getBoundingClientRect();
    const horizontal = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const vertical = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    const clamp = (value) => Math.max(-1, Math.min(1, value));
    const x = clamp(horizontal);
    mascot.style.setProperty('--gaze-x', (x * 8) + 'px');
    mascot.style.setProperty('--gaze-y', (clamp(vertical) * 5) + 'px');
    mascot.style.setProperty('--gaze-rotate', (x * 2) + 'deg');
  };

  const resetMascotPointer = (event) => {
    const mascot = event.currentTarget.querySelector('.login-mascot-panel');
    if (!mascot) return;
    mascot.style.setProperty('--gaze-x', '0px');
    mascot.style.setProperty('--gaze-y', '0px');
    mascot.style.setProperty('--gaze-rotate', '0deg');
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
      <div className="login-reference-shell" onPointerMove={handleMascotPointer} onPointerLeave={resetMascotPointer}>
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
