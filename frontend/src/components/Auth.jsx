
import { useState } from 'react';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  Moon,
  Sun,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

import api from '../api/axios';
import './Auth.css';

function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [theme, setTheme] = useState(
    document.documentElement.getAttribute('data-theme') || 'light'
  );

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
  });

  const updateField = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';

    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (mode === 'register' && form.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        const response = await api.post('/auth/register', {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          password: form.password,
        });

        setSuccess(response.data.message || 'Account created successfully!');

        setForm({
          full_name: '',
          email: form.email.trim(),
          password: '',
        });

        setMode('login');
      } else {
        const response = await api.post('/auth/login', {
          email: form.email.trim(),
          password: form.password,
        });

        localStorage.setItem('vaultora_token', response.data.token);
        localStorage.setItem(
          'vaultora_user',
          JSON.stringify(response.data.user)
        );

        onLogin(response.data.user);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';

  return (
    <div className="auth-page">

      <div className="auth-topbar">
        <a href="/" className="auth-brand">
          <div className="auth-brand-icon">
            <ShieldCheck size={24} />
          </div>
          <span>VAULTORA</span>
        </a>

        <button
          className="auth-theme-button"
          onClick={toggleTheme}
          type="button"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
        </button>
      </div>

      <main className="auth-main">

        <section className="auth-visual">
          <div className="visual-content">
            <div className="visual-tag">
              <Sparkles size={15} />
              SMART ASSET CARE
            </div>

            <h1>
              Your possessions.
              <br />
              <span>Always protected.</span>
            </h1>

            <p>
              One intelligent space to manage your products,
              warranties and everything that matters.
            </p>

            <div className="visual-features">
              <div>
                <CheckCircle2 size={19} />
                <span>Every product, organised</span>
              </div>
              <div>
                <CheckCircle2 size={19} />
                <span>Never miss a warranty expiry</span>
              </div>
              <div>
                <CheckCircle2 size={19} />
                <span>Your important records, together</span>
              </div>
            </div>
          </div>

          <div className="visual-decoration decoration-one" />
          <div className="visual-decoration decoration-two" />

          <div className="visual-footer">
            <span>© 2026 VAULTORA</span>
            <span>Protect what matters.</span>
          </div>
        </section>

        <section className="auth-form-section">
          <div className="auth-form-container">

            <div className="auth-mobile-brand">
              <ShieldCheck size={23} />
              VAULTORA
            </div>

            <div className="auth-heading">
              <span className="auth-eyebrow">
                {isRegister ? 'GET STARTED' : 'WELCOME BACK'}
              </span>

              <h2>
                {isRegister ? 'Create your account' : 'Welcome back'}
              </h2>

              <p>
                {isRegister
                  ? 'Start managing your products smarter.'
                  : 'Sign in to continue to your personal workspace.'}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={!isRegister ? 'selected' : ''}
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
              >
                Sign in
              </button>

              <button
                type="button"
                className={isRegister ? 'selected' : ''}
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccess('');
                }}
              >
                Create account
              </button>
            </div>

            {error && (
              <div className="auth-message auth-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="auth-message auth-success" role="status">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">

              {isRegister && (
                <div className="auth-field">
                  <label htmlFor="full_name">Full name</label>
                  <div className="auth-input-wrapper">
                    <UserRound size={18} />
                    <input
                      id="full_name"
                      name="full_name"
                      type="text"
                      placeholder="Enter your full name"
                      value={form.full_name}
                      onChange={updateField}
                      required
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="email">Email address</label>
                <div className="auth-input-wrapper">
                  <Mail size={18} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={updateField}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="password">Password</label>
                <div className="auth-input-wrapper">
                  <LockKeyhole size={18} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={updateField}
                    required
                    minLength={8}
                    autoComplete={
                      isRegister ? 'new-password' : 'current-password'
                    }
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </div>

                {isRegister && (
                  <span className="field-hint">
                    Use at least 8 characters.
                  </span>
                )}
              </div>

              {!isRegister && (
                <div className="auth-options">
                  <label className="remember-option">
                    <input type="checkbox" />
                    <span>Remember me</span>
                  </label>
                  <span className="forgot-placeholder">
                    Secure sign in
                  </span>
                </div>
              )}

              <button
                className="auth-submit-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? 'Please wait...'
                  : isRegister
                    ? 'Create my account'
                    : 'Sign in to VAULTORA'}

                {!loading && <ArrowRight size={18} />}
              </button>

            </form>

            <div className="auth-divider">
              <span>SECURE ACCESS</span>
            </div>

            <p className="auth-bottom-text">
              {isRegister
                ? 'Already have an account?'
                : "Don't have an account?"}

              <button
                type="button"
                onClick={() => {
                  setMode(isRegister ? 'login' : 'register');
                  setError('');
                  setSuccess('');
                }}
              >
                {isRegister ? 'Sign in' : 'Create account'}
              </button>
            </p>

          </div>
        </section>

      </main>
    </div>
  );
}

export default Auth;
