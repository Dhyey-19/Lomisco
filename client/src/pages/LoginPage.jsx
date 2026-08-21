import React, { useState } from 'react';
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Zap, 
  ShieldCheck, 
  Sparkles,
  CheckCircle2,
  Layers
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage({ onNavigateToSignup }) {
  const { login } = useAuth();
  const { addToast } = useToast();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      addToast('Please enter both username and password.', 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await login(username, password, rememberMe);
      addToast(`Welcome back, ${res.user.full_name || res.user.username}!`, 'success');
    } catch (err) {
      addToast(err.message || 'Login failed. Please check your credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 1-Click Quick Demo Login for testing ease
  const handleQuickDemo = async () => {
    setUsername('admin');
    setPassword('password123');
    try {
      setLoading(true);
      const res = await login('admin', 'password123', true);
      addToast(`Welcome back, ${res.user.full_name}! (Demo Admin)`, 'success');
    } catch (err) {
      addToast(err.message || 'Demo login failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      {/* Dynamic Animated Blobs */}
      <div className="auth-bg-blob-1" />
      <div className="auth-bg-blob-2" />

      {/* Main Glassmorphism Card */}
      <div 
        className="glass-panel animate-fade-in" 
        style={{
          width: '100%',
          maxWidth: '460px',
          borderRadius: 'var(--radius-lg)',
          padding: '36px 32px',
          position: 'relative',
          zIndex: 10,
          boxShadow: '0 12px 36px rgba(15, 23, 42, 0.08)',
          border: '1px solid #e2e8f0',
        }}
      >
        {/* Brand & Heading */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            background: 'var(--accent-gradient)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            marginBottom: '14px',
            boxShadow: '0 8px 24px var(--accent-glow)',
          }}>
            <Zap size={28} fill="#ffffff" />
          </div>

          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
            Welcome to Lomisco
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Sign in to access your local database workspace
          </p>
        </div>

        {/* Demo Fast-Login Pill */}
        <div style={{
          background: 'rgba(99, 102, 241, 0.08)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
          borderRadius: 'var(--radius-md)',
          padding: '12px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="#818cf8" />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Quick test account: <strong style={{ color: 'var(--text-primary)' }}>admin / password123</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleQuickDemo}
            style={{
              background: 'var(--accent-primary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              color: '#ffffff',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '4px 8px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'background var(--transition-fast)'
            }}
          >
            Auto Fill & Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Username / Email Input */}
          <div className="input-group">
            <label className="input-label">Username or Email</label>
            <div className="input-field-wrapper">
              <User size={18} className="input-icon-left" />
              <input
                type="text"
                id="login-username"
                className="input-field has-left-icon"
                placeholder="e.g. admin or username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="input-label">Password</label>
            </div>
            <div className="input-field-wrapper">
              <Lock size={18} className="input-icon-left" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-password"
                className="input-field has-left-icon has-right-icon"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="input-icon-right"
                onClick={() => setShowPassword(prev => !prev)}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox & Feature explanation */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            margin: '18px 0 24px 0',
          }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              userSelect: 'none',
              fontSize: '0.875rem',
              color: 'var(--text-secondary)',
            }}>
              <input
                type="checkbox"
                id="login-remember-me"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{
                  width: '18px',
                  height: '18px',
                  accentColor: 'var(--accent-primary)',
                  cursor: 'pointer',
                  borderRadius: '4px',
                }}
              />
              <span>Remember me on this device</span>
            </label>

            <span className="badge badge-emerald" style={{ fontSize: '0.68rem' }}>
              {rememberMe ? '30-Day Session' : 'Browser Session'}
            </span>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            id="login-submit-btn"
            disabled={loading}
            className="btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '0.95rem' }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="pulse-glow">Signing In...</span>
              </span>
            ) : (
              <>
                <span>Sign In to Dashboard</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Switch to Signup */}
        <div style={{
          marginTop: '28px',
          paddingTop: '20px',
          borderTop: '1px solid var(--border-subtle)',
          textAlign: 'center',
          fontSize: '0.875rem',
          color: 'var(--text-secondary)',
        }}>
          Don't have an account?{' '}
          <button
            onClick={onNavigateToSignup}
            id="login-switch-signup-btn"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--accent-primary)',
              fontWeight: 700,
              cursor: 'pointer',
              marginLeft: '4px',
              textDecoration: 'underline'
            }}
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  );
}
