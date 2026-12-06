import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import {
  FaArrowLeft,
  FaArrowRight,
  FaBookOpen,
  FaCheckCircle,
  FaClock,
  FaKey,
  FaLightbulb,
  FaLock,
  FaMagic,
  FaShieldAlt,
  FaUserGraduate
} from 'react-icons/fa';
import api, { getApiErrorMessage } from '../api/client';
import LogoIcon from '../components/LogoIcon';
import '../styles/GuestJoin.css';

function LearningOrbit() {
  return (
    <div className="guest-learning-orbit" aria-hidden="true">
      <div className="guest-orbit-ring ring-a" />
      <div className="guest-orbit-ring ring-b" />
      <div className="guest-orbit-ring ring-c" />
      <div className="guest-orbit-book">
        <div className="guest-book-pages">
          <span /><span /><span />
          <i /><i /><i />
        </div>
        <div className="guest-book-cover" />
      </div>
      <span className="guest-orbit-spark spark-a"><FaLightbulb /></span>
      <span className="guest-orbit-spark spark-b"><FaMagic /></span>
      <span className="guest-orbit-spark spark-c"><FaCheckCircle /></span>
      <span className="guest-orbit-dot dot-a" />
      <span className="guest-orbit-dot dot-b" />
      <span className="guest-orbit-dot dot-c" />
      <div className="guest-orbit-caption">
        <strong>Ready, set, learn!</strong>
        <small>Your next challenge is waiting</small>
      </div>
    </div>
  );
}

export default function GuestJoinPage({ currentUser, onGuestJoined }) {
  const navigate = useNavigate();
  const [name, setName] = useState(currentUser?.name || '');
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isGuest = Boolean(currentUser?.isGuest);
  const isSignedInStudent = Boolean(currentUser && !currentUser.isGuest);

  const greeting = useMemo(
    () => isGuest ? 'Welcome back' : isSignedInStudent ? 'Ready for your next quiz?' : 'Your next learning challenge starts here.',
    [isGuest, isSignedInStudent]
  );

  const handleJoin = async (event) => {
    event.preventDefault();
    setError('');

    const cleanCode = accessCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length !== 8) {
      setError('Please enter the complete 8-character code from your teacher.');
      return;
    }

    if (!isSignedInStudent && !isGuest && name.trim().length < 2) {
      setError('Please enter your name so your teacher can identify your submission.');
      return;
    }

    setLoading(true);
    try {
      let quizId;

      if (isSignedInStudent) {
        const { data } = await api.post('/quizzes/access/by-code', { accessCode: cleanCode });
        quizId = data.quiz?._id;
        if (!data.success || !quizId) {
          throw new Error(data.message || 'We could not open this assessment.');
        }
      } else if (isGuest) {
        quizId = currentUser.guestQuizId;
        const { data } = await api.post('/quizzes/' + quizId + '/access', { accessCode: cleanCode });
        if (!data.success || !data.quiz) {
          throw new Error(data.message || 'We could not open this assessment.');
        }
      } else {
        let guestKey = localStorage.getItem('learnexa-guest-key');
        if (!guestKey) {
          const random = new Uint8Array(32);
          window.crypto.getRandomValues(random);
          guestKey = Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('');
          localStorage.setItem('learnexa-guest-key', guestKey);
        }

        const { data } = await api.post('/quizzes/guest-access', {
          name: name.trim(),
          accessCode: cleanCode,
          guestKey
        });
        quizId = data.quiz?._id;
        if (!data.success || !quizId || !data.token || !data.user) {
          throw new Error(data.message || 'We could not create your guest session.');
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        onGuestJoined?.(data.user);
      }

      sessionStorage.setItem('learnexa-quiz-code-' + quizId, cleanCode);
      navigate('/quiz/' + quizId + '/attempt');
    } catch (requestError) {
      setError(getApiErrorMessage(
        requestError,
        'The code could not be verified. Check it with your teacher and try again.'
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="guest-join-page">
      <div className="guest-join-background" aria-hidden="true">
        <span className="guest-bg-orb orb-one" />
        <span className="guest-bg-orb orb-two" />
        <span className="guest-bg-orb orb-three" />
        <span className="guest-bg-grid" />
      </div>

      <header className="guest-join-header">
        <button type="button" className="guest-join-brand" onClick={() => navigate('/')}>
          <span><LogoIcon size={28} /></span>
          <strong>LearnExa</strong>
          <small>LEARN · EXPLORE · EXCEL</small>
        </button>
        <button type="button" className="guest-back-link" onClick={() => navigate('/')}>
          <FaArrowLeft /> Back to home
        </button>
      </header>

      <section className="guest-join-main">
        <div className="guest-join-illustration">
          <span className="guest-join-kicker"><FaBookOpen /> A new challenge awaits</span>
          <h1>Learn something.<br /><em>Prove what you know.</em></h1>
          <p>Enter the code your teacher shared and jump straight into your assessment. No student account or password needed.</p>

          <div className="guest-join-points">
            <span><i><FaKey /></i> One simple access code</span>
            <span><i><FaClock /></i> Your assessment stays timed</span>
            <span><i><FaLock /></i> Your attempt stays protected</span>
          </div>
          <LearningOrbit />
        </div>

        <div className="guest-join-form-wrap">
          <div className="guest-join-card">
            <div className="guest-form-top-icon"><FaUserGraduate /></div>
            <span className="guest-form-overline">{isSignedInStudent ? 'STUDENT WORKSPACE' : isGuest ? 'GUEST WORKSPACE' : 'QUICK STUDENT ACCESS'}</span>
            <h2>{greeting}</h2>
            <p className="guest-form-description">
              {isSignedInStudent || isGuest
                ? 'Enter the assessment code shared by your teacher to continue.'
                : 'Join your teacher’s assessment in just two quick steps.'}
            </p>

            {error && <Alert variant="danger" className="guest-join-error">{error}</Alert>}

            <Form onSubmit={handleJoin} className="guest-join-form">
              {!isSignedInStudent && !isGuest && (
                <Form.Group>
                  <Form.Label htmlFor="guest-student-name">Your name</Form.Label>
                  <Form.Control
                    id="guest-student-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    maxLength={80}
                    required
                    minLength={2}
                  />
                  <Form.Text>Your name will appear with your submission for your teacher.</Form.Text>
                </Form.Group>
              )}

              <Form.Group>
                <div className="guest-code-label-row">
                  <Form.Label htmlFor="guest-access-code">Assessment code</Form.Label>
                  <span>8 characters</span>
                </div>
                <div className="guest-code-input-wrap">
                  <FaKey />
                  <Form.Control
                    id="guest-access-code"
                    value={accessCode}
                    onChange={(event) => setAccessCode(
                      event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
                    )}
                    placeholder="A7K9P2XZ"
                    autoComplete="off"
                    autoCapitalize="characters"
                    maxLength={8}
                    minLength={8}
                    required
                    className="guest-code-input"
                  />
                  <span className="guest-code-count">{accessCode.length}/8</span>
                </div>
                <Form.Text>Ask your teacher if you have not received a code.</Form.Text>
              </Form.Group>

              <Button type="submit" className="guest-join-submit" disabled={loading || accessCode.length !== 8 || ((!isSignedInStudent && !isGuest) && name.trim().length < 2)}>
                {loading ? <><Spinner animation="border" size="sm" /> Checking code...</> : <>Join assessment <FaArrowRight /></>}
              </Button>
            </Form>

            <div className="guest-join-divider"><span>NO ACCOUNT REQUIRED</span></div>
            <div className="guest-join-security"><FaShieldAlt /> Your attempt is saved securely and shared with your teacher.</div>
            {!isSignedInStudent && !isGuest && (
              <div className="guest-join-signin">
                Already have an account? <button type="button" onClick={() => navigate('/login', { state: { role: 'Student' } })}>Log in instead</button>
              </div>
            )}
          </div>
          <div className="guest-join-footer">© {new Date().getFullYear()} LearnExa · Learn · Explore · Excel</div>
        </div>
      </section>
    </main>
  );
}

