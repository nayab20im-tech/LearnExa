import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import {
  FaArrowLeft,
  FaChartLine,
  FaCheck,
  FaEye,
  FaEyeSlash,
  FaGoogle,
  FaGraduationCap,
  FaLongArrowAltRight,
  FaShieldAlt,
  FaUsers
} from 'react-icons/fa';
import api, { getApiErrorMessage, getGoogleAuthUrl } from '../api/client';
import LogoIcon from '../components/LogoIcon';
import '../styles/Auth.css';
import '../styles/LoginExperience.css';

export default function LoginPage({ onAuthenticated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
        if (data.token) {
          localStorage.setItem('token', data.token);
        }

        onAuthenticated(data.user);
        navigate('/dashboard', { replace: true });
      }
    } catch (requestError) {
      setError(getApiErrorMessage(
        requestError,
        'Sign in failed. Check your email and password.'
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.assign(getGoogleAuthUrl());
  };

  return (
    <main className="auth-page auth-login-page">
      <div className="login-experience">
        <section className="login-showcase" aria-label="LearnExa learning platform">
          <div className="login-ambient" aria-hidden="true">
            <span className="login-ambient-orb orb-one" />
            <span className="login-ambient-orb orb-two" />
            <span className="login-ambient-orb orb-three" />
            <span className="login-ambient-grid" />
          </div>

          <a className="login-brand" href="/" aria-label="LearnExa home">
            <span className="login-brand-mark"><LogoIcon size={36} /></span>
            <span>
              <strong>LearnExa</strong>
              <small>LEARN · EXPLORE · EXCEL</small>
            </span>
          </a>

          <div className="login-showcase-copy">
            <span className="login-overline"><i /> YOUR LEARNING SPACE</span>
            <h1>Learn with purpose.<br /><em>Grow with confidence.</em></h1>
            <p>
              Everything you need to create assessments, understand progress,
              and make every learning experience count.
            </p>

            <div className="login-benefits">
              <div>
                <span className="benefit-icon"><FaGraduationCap /></span>
                <span><strong>Learning that stays on track</strong><small>Keep assessments and progress in one place.</small></span>
                <FaCheck className="benefit-check" />
              </div>
              <div>
                <span className="benefit-icon"><FaChartLine /></span>
                <span><strong>Feedback with a purpose</strong><small>Know what is going well and what comes next.</small></span>
                <FaCheck className="benefit-check" />
              </div>
              <div>
                <span className="benefit-icon"><FaShieldAlt /></span>
                <span><strong>A focused, secure workspace</strong><small>Your role and tools stay organised.</small></span>
                <FaCheck className="benefit-check" />
              </div>
            </div>
          </div>

          <div className="login-showcase-footer">
            <span><FaUsers /> For students and educators</span>
            <span>© {new Date().getFullYear()} LearnExa</span>
          </div>

          <div className="login-orbit-art" aria-hidden="true">
            <span className="orbit-ring ring-one" />
            <span className="orbit-ring ring-two" />
            <span className="orbit-ring ring-three" />
            <i className="orbit-dot dot-one" />
            <i className="orbit-dot dot-two" />
            <i className="orbit-dot dot-three" />
          </div>
        </section>

        <section className="login-form-side">
          <button className="login-back-home" type="button" onClick={() => navigate('/')}>
            <FaArrowLeft /> Back to home
          </button>

          <div className="login-card-wrap">
            <div className="login-card">
              <div className="login-card-heading">
                <span className="login-role-chip">{selectedRole} workspace</span>
                <h2>Welcome back</h2>
                <p>Enter your details to access your LearnExa account.</p>
              </div>

              {error && <Alert variant="danger" className="login-error">{error}</Alert>}

              <Form onSubmit={handleLogin} className="login-clean-form">
                <Form.Group className="login-clean-field">
                  <Form.Label htmlFor="login-email">Email address</Form.Label>
                  <Form.Control
                    id="login-email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    autoComplete="email"
                    autoFocus
                  />
                </Form.Group>

                <Form.Group className="login-clean-field">
                  <div className="login-password-label">
                    <Form.Label htmlFor="login-password">Password</Form.Label>
                    <span>Keep your account secure</span>
                  </div>
                  <div className="login-password-control">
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
                      className="login-password-toggle"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </Form.Group>

                <Button type="submit" className="login-submit" disabled={loading}>
                  {loading ? (
                    <><Spinner animation="border" size="sm" /> Signing in...</>
                  ) : (
                    <>Sign in <FaLongArrowAltRight /></>
                  )}
                </Button>
              </Form>

              <div className="login-divider"><span>OR</span></div>

              <Button
                type="button"
                className="login-google"
                onClick={handleGoogleLogin}
                disabled={loading}
              >
                <FaGoogle /> Continue with Google
              </Button>

              <p className="login-create-account">
                New to LearnExa?
                <button type="button" onClick={() => navigate('/register')}>Create an account</button>
              </p>
            </div>

            <div className="login-trust-note">
              <FaShieldAlt />
              <span>Your learning space, protected and ready when you are.</span>
            </div>
          </div>

          <div className="login-side-footer">
            <span>LearnExa · Learn · Explore · Excel</span>
            <span>Secure access</span>
          </div>
        </section>
      </div>
    </main>
  );
}
