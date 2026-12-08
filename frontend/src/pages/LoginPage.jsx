import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IconBrandCross,
  IconClock,
  IconEye,
  IconEyeOff,
  IconShield,
  IconVideo,
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getDefaultRouteForRole } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      navigate(getDefaultRouteForRole(role), { replace: true });
    }
  }, [token, role, navigate]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMessage('');
    setFieldErrors({});
  };

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (mode === 'register') {
      if (!name.trim()) {
        errors.name = 'Full name is required.';
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        errors.phone = 'Phone number must be exactly 10 digits.';
      }
      if (!password || password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      }
      if (confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    } else if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password,
          },
        });

        setPassword('');
        setConfirmPassword('');
        setFieldErrors({});
        setMode('login');
        setSuccessMessage(
          'Patient account created successfully. Sign in with your email and password.'
        );
      } else {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: { email: email.trim(), password },
        });

        login(data.user, data.token);
        navigate(getDefaultRouteForRole(data.user?.role), {
          replace: true,
        });
      }
    } catch (err) {
      setError(
        err.message ||
          (mode === 'register'
            ? 'Registration failed. Please verify your details.'
            : 'Login failed. Please check your credentials.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-brand-panel" aria-label="MediSlot overview">
        <div className="auth-brand-top">
          <div className="auth-brand-logo">
            <span className="brand-mark">
              <IconBrandCross size={18} />
            </span>
            <div>
              <div className="brand-name">
                Medi<span className="brand-accent">Slot</span>
              </div>
              <div className="brand-sub">Clinic Appointment Platform</div>
            </div>
          </div>
          <span className="auth-brand-badge">Healthcare Suite</span>
        </div>

        <div className="auth-hero-copy">
          <h1>Precision clinic scheduling for patients and physicians.</h1>
          <p>
            Manage specialist consultations, real-time slot availability, and
            structured clinical workflows from one unified portal.
          </p>
        </div>

        <div className="auth-preview-window" aria-hidden="true">
          <div className="preview-window-bar">
            <div className="preview-dots">
              <span />
              <span />
              <span />
            </div>
            <span className="preview-window-title">
              Clinic Operations Preview
            </span>
          </div>

          <div className="preview-metrics-row">
            <div className="preview-metric">
              <span className="preview-metric-label">Clinic Hours</span>
              <span className="preview-metric-value">09:00–12:30</span>
            </div>
            <div className="preview-metric">
              <span className="preview-metric-label">Video Fee</span>
              <span className="preview-metric-value preview-metric-teal">
                20% Off
              </span>
            </div>
            <div className="preview-metric">
              <span className="preview-metric-label">Daily Slots</span>
              <span className="preview-metric-value">8 Slots</span>
            </div>
          </div>

          <div className="preview-schedule-list">
            <div className="preview-schedule-item">
              <div className="preview-schedule-left">
                <span className="preview-slot-chip">09:30</span>
                <span>In-Person Consultation</span>
              </div>
              <span className="preview-status-pill">Booked</span>
            </div>
            <div className="preview-schedule-item">
              <div className="preview-schedule-left">
                <span className="preview-slot-chip">11:00</span>
                <span>Video Consultation</span>
              </div>
              <span className="preview-status-pill">Checked-In</span>
            </div>
          </div>
        </div>

        <div className="auth-trust-row">
          <span className="auth-trust-item">
            <IconShield size={16} />
            Role-Protected JWT Access
          </span>
          <span className="auth-trust-item">
            <IconClock size={16} />
            Conflict-Free Slot Locking
          </span>
          <span className="auth-trust-item">
            <IconVideo size={16} />
            In-Person &amp; Video Visits
          </span>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div className="auth-mobile-brand">
            <span className="brand-mark">
              <IconBrandCross size={18} />
            </span>
            <div>
              <div className="brand-name" style={{ color: 'var(--navy-900)' }}>
                Medi<span style={{ color: 'var(--teal-600)' }}>Slot</span>
              </div>
              <div className="brand-sub" style={{ color: 'var(--text-muted)' }}>
                Clinic Appointment Portal
              </div>
            </div>
          </div>

          <div
            className="auth-tabs"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register Patient
            </button>
          </div>

          <div className="auth-card-header">
            <h2>
              {mode === 'login'
                ? 'Welcome back'
                : 'Create a patient account'}
            </h2>
            <p className="page-subtitle">
              {mode === 'login'
                ? 'Patients and doctors sign in using their registered credentials.'
                : 'Register once to book clinic appointments and manage visits.'}
            </p>
          </div>

          {successMessage && (
            <div className="alert alert-success" role="status">
              {successMessage}
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack" noValidate>
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  className={`form-control ${fieldErrors.name ? 'input-error' : ''}`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ananya Verma"
                  autoComplete="name"
                />
                {fieldErrors.name && (
                  <span className="field-error">{fieldErrors.name}</span>
                )}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                className={`form-control ${fieldErrors.email ? 'input-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {fieldErrors.email && (
                <span className="field-error">{fieldErrors.email}</span>
              )}
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="phone">Phone Number (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  className={`form-control ${fieldErrors.phone ? 'input-error' : ''}`}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  autoComplete="tel"
                />
                {fieldErrors.phone && (
                  <span className="field-error">{fieldErrors.phone}</span>
                )}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-control ${fieldErrors.password ? 'input-error' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'register'
                      ? 'Minimum 6 characters'
                      : 'Enter your password'
                  }
                  autoComplete={
                    mode === 'register' ? 'new-password' : 'current-password'
                  }
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <IconEyeOff /> : <IconEye />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error">{fieldErrors.password}</span>
              )}
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="password-input-wrap">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    className={`form-control ${
                      fieldErrors.confirmPassword ? 'input-error' : ''
                    }`}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                  >
                    {showConfirmPassword ? <IconEyeOff /> : <IconEye />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <span className="field-error">
                    {fieldErrors.confirmPassword}
                  </span>
                )}
              </div>
            )}

            <button
              type="submit"
              className={`btn btn-block ${
                mode === 'register' ? 'btn-teal' : 'btn-primary'
              }`}
              disabled={submitting}
            >
              {submitting
                ? mode === 'register'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : mode === 'register'
                  ? 'Create Patient Account'
                  : 'Sign In'}
            </button>
          </form>

          {mode === 'register' && (
            <div className="auth-role-note">
              Registration creates a patient account. Clinic doctors sign in
              through the Sign In tab using assigned credentials.
            </div>
          )}

          <p className="auth-switch-hint">
            {mode === 'login' ? (
              <>
                New patient?{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => switchMode('register')}
                >
                  Register Patient
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => switchMode('login')}
                >
                  Sign In
                </button>
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
