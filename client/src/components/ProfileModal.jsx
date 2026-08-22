import React, { useState } from 'react';
import { X, User, Mail, Shield, Check, RefreshCw, Smartphone, Key } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfileModal({ isOpen, onClose }) {
  const { user, token, updateUser, rememberMe } = useAuth();
  const { addToast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ fullName, email, avatar })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast('Profile updated successfully!', 'success');
        updateUser(data.user);
        onClose();
      } else {
        addToast(data.message || 'Failed to update profile', 'error');
      }
    } catch (err) {
      addToast(err.message || 'Profile update error', 'error');
    } finally {
      setSaving(false);
    }
  };

  const regenerateAvatar = () => {
    const seed = Math.random().toString(36).substring(2, 9);
    setAvatar(`https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)',
      zIndex: 2000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: '480px',
        borderRadius: 'var(--radius-lg)',
        padding: '28px',
        position: 'relative',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
            }}>
              <User size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Account & Profile</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Manage your personal credentials and session</p>
            </div>
          </div>

          <button onClick={onClose} className="btn-ghost" style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Avatar Display & Regenerate */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '14px',
          background: 'var(--bg-elevated)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
        }}>
          <img
            src={avatar || user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=admin'}
            alt={fullName}
            style={{ width: '56px', height: '56px', borderRadius: '50%', border: '2px solid var(--accent-primary)' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              @{user?.username}
            </span>
            <button
              type="button"
              onClick={regenerateAvatar}
              className="btn-ghost"
              style={{
                padding: '4px 8px',
                fontSize: '0.75rem',
                border: '1px solid var(--border-subtle)',
                width: 'fit-content'
              }}
            >
              <RefreshCw size={12} /> Randomize Avatar
            </button>
          </div>
        </div>

        {/* Remember Me Session Status Badge */}
        <div style={{
          padding: '12px 14px',
          background: rememberMe ? 'rgba(16, 185, 129, 0.08)' : 'rgba(59, 130, 246, 0.08)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <Key size={16} color={rememberMe ? '#34d399' : '#60a5fa'} />
          <div style={{ fontSize: '0.8rem' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              Session Status: {rememberMe ? 'Persistent (Remember Me Enabled)' : 'Single Session'}
            </span>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
              {rememberMe ? 'Stored in localStorage (auto-login enabled across browser restarts)' : 'Stored in sessionStorage (clears when browser tab closes)'}
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdate}>
          <div className="input-group">
            <label className="input-label">Full Name</label>
            <input
              type="text"
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
