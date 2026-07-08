import { useState, useEffect, Fragment } from 'react';
import client from '../api/client';
import { useNavigate } from 'react-router-dom';
import {
  Shield, User, GraduationCap, Mail, Lock, LogIn, Eye, EyeOff,
  ShieldCheck, BarChart3, Bell, Sun, Moon, Globe, Phone, AtSign,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Login.css';
import './Login.animations.css';

const ROLES = [
  { key: 'Administrator', label: 'Admin', Icon: Shield },
  { key: 'Warden', label: 'Warden', Icon: User },
  { key: 'Student', label: 'Student', Icon: GraduationCap },
];

const FEATURES = [
  { Icon: ShieldCheck, title: 'Secure Access', sub: 'Role-based authentication' },
  { Icon: BarChart3, title: 'Real-time Insights', sub: 'Analytics and reporting dashboard' },
  { Icon: Bell, title: 'Instant Updates', sub: 'Notifications and announcements' },
];

const CONTACTS = [
  { Icon: Globe, text: 'icst.edu.lk', href: 'https://icst.edu.lk' },
  { Icon: Phone, text: '+94 74 344 4444', href: 'tel:+94743444444' },
  { Icon: AtSign, text: 'info@icst.edu.lk', href: 'mailto:info@icst.edu.lk' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('icst_theme') || 'light');

  // Purge any credential-related value that may have been stored previously.
  useEffect(() => {
    localStorage.removeItem('icst_remember_email');
  }, []);

  // Selecting a different role only updates the highlight and resets the form —
  // it never inserts credentials.
  function pickRole(key) {
    if (key === role) return;
    setRole(key);
    setEmail('');
    setPassword('');
    setError('');
    setNote('');
    setRemember(false);
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.dataset.bsTheme = next;
    localStorage.setItem('icst_theme', next);
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setNote('');

    const em = email.trim();
    if (!em && !password) return setError('Please enter your email and password.');
    if (!em) return setError('Please enter your email.');
    if (!password) return setError('Please enter your password.');

    setLoading(true);
    try {
      await login(em, password, role);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Is the API running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-wrap">
      {/* ---------------- LEFT ---------------- */}
      <div className="lg-left">
        <div className="lg-orb a" />
        <div className="lg-orb b" />
        <div className="lg-orb c" />
        <div className="lg-orb d" />
        <div className="lg-particles" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, i) => <span key={i} />)}
        </div>

        <div className="lg-inner">
          <div className="lg-brand">
            <img className="lg-emblem" src="/icst-emblem.png" alt="ICST" />
          </div>

          <h1 className="lg-title">
            <span className="lg-title-line1"><span className="lg-icst">ICST</span> <span className="g">Hostel</span></span>
            <span className="lg-title-line2">Management System</span>
          </h1>
          <p className="lg-desc">A centralized platform for hostel management, room allocation, fee management, complaints and more.</p>

          <div className="lg-feats">
            {FEATURES.map(({ Icon, title, sub }) => (
              <div className="lg-feat" key={title}>
                <span className="fchip"><Icon className="icon" /></span>
                <div className="ft"><strong>{title}</strong><small>{sub}</small></div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg-contact">
          {CONTACTS.map(({ Icon, text, href }, i) => (
            <Fragment key={text}>
              {i > 0 && <span className="dot">|</span>}
              <a className="item" href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}><Icon className="icon" /> {text}</a>
            </Fragment>
          ))}
        </div>
      </div>

      {/* ---------------- CURVED GOLD DIVIDER (single bulge) ---------------- */}
      <svg className="lg-divider" viewBox="0 0 700 1000" preserveAspectRatio="none" aria-hidden="true">
        <path className="fill-navy" d="M511,0 C671,220 671,780 511,1000 L520,1000 C680,780 680,220 520,0 Z" />
        <path className="fill-gold" d="M520,0 C680,220 680,780 520,1000 L536,1000 C696,780 696,220 536,0 Z" />
        <path className="fill-bg" d="M700,0 L536,0 C696,220 696,780 536,1000 L700,1000 Z" />
      </svg>

      {/* ---------------- RIGHT ---------------- */}
      <div className="lg-right">
        <button className="lg-theme" onClick={toggleTheme} type="button">
          {theme === 'dark' ? <Moon className="icon" /> : <Sun className="icon" />}
          {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
        </button>

        <form className="lg-card" onSubmit={submit}>
          <h3>Welcome <span className="m">Back!</span></h3>
          <div className="lg-sub">Sign in to continue to your dashboard</div>

          <div className="lg-roles" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {ROLES.map(({ key, label, Icon }) => (
              <div key={key} className={'lg-role' + (role === key ? ' active' : '')} onClick={() => pickRole(key)}>
                <Icon className="icon" /> {label}
              </div>
            ))}
          </div>

          {error && <div className="lg-error">{error}</div>}
          {note && <div className="lg-note">{note}</div>}

          <div className="lg-field">
            <Mail className="fi" />
            <input type="email" value={email} placeholder="Enter your email" autoComplete="off" onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div className="lg-field">
            <Lock className="fi" />
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              placeholder="Enter your password"
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="lg-eye" onClick={() => setShowPass((s) => !s)} aria-label="Toggle password">
              {showPass ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          </div>

          <div className="lg-row">
            <label className="lg-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <button type="button" className="lg-forgot" onClick={async () => {
              const em = email.trim();
              if (!em) { setError('Enter your email first, then click Forgot Password.'); return; }
              setError('');
              try {
                const { data } = await client.post('/auth/forgot-password', { email: em });
                setNote(data.message);
              } catch {
                setNote('Your request has been sent to the hostel administration.');
              }
            }}>
              Forgot Password?
            </button>
          </div>

          <button className="lg-btn" type="submit" disabled={loading}>
            <LogIn size={18} /> {loading ? 'Signing in…' : `Sign In as ${role}`}
          </button>

          <div className="lg-secure">
            <span className="si"><ShieldCheck size={18} /></span>
            <div>
              <strong>Protected by ICST Security</strong>
              <small>Your data is safe with us</small>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
