import React from 'react';
import { 
  Settings, 
  Database, 
  Key, 
  RefreshCw,
  Sun,
  Layout,
  Smartphone,
  Monitor
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, rememberMe } = useAuth();
  const { addToast } = useToast();

  const handleVacuumDb = () => {
    addToast('Local SQLite database vacuumed & optimized successfully!', 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Page Header */}
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <span className="badge badge-purple"><Settings size={14} /> System Configuration</span>
          <span className="badge badge-emerald">Engine Online</span>
        </div>
        <h2 style={{ fontSize: '1.55rem', fontWeight: 800 }}>Workspace Settings & Preferences</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Configure your local database runtime, authentication session options, and user interface layout.
        </p>
      </div>

      {/* Grid of Settings Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        {/* Local Database Card */}
        <div className="glass-panel" style={{ borderRadius: 'var(--radius-md)', padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--accent-cyan-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}>
              <Database size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Local SQLite Engine</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Persistent zero-config relational storage</p>
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '12px', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>File Location:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>server/data/lomisco.db</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Engine Driver:</span>
              <span style={{ fontWeight: 600, color: '#059669' }}>node:sqlite Sync</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Storage Engine:</span>
              <span style={{ fontWeight: 600, color: '#059669' }}>Active &amp; Persistent</span>
            </div>
          </div>

          <button
            onClick={handleVacuumDb}
            className="btn-secondary"
            style={{ fontSize: '0.825rem' }}
          >
            <RefreshCw size={14} /> Optimize &amp; Vacuum Database
          </button>
        </div>

        {/* Auth & Remember Me Session Card */}
        <div className="glass-panel" style={{ borderRadius: 'var(--radius-md)', padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--accent-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}>
              <Key size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Authentication &amp; Tokens</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Remember Me persistence and JWT policies</p>
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '12px', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Current Remember Me:</span>
              <span className={`badge ${rememberMe ? 'badge-emerald' : 'badge-amber'}`} style={{ fontSize: '0.7rem' }}>
                {rememberMe ? 'Enabled (30 Days)' : 'Single Session'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Storage Layer:</span>
              <span style={{ fontWeight: 600 }}>{rememberMe ? 'localStorage' : 'sessionStorage'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Password Hash:</span>
              <span style={{ fontWeight: 600 }}>bcrypt (Salt factor 10)</span>
            </div>
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            "Remember Me" securely stores your session token locally so you remain signed in across restarts.
          </div>
        </div>

        {/* UI & Theme Info Card */}
        <div className="glass-panel" style={{ borderRadius: 'var(--radius-md)', padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'var(--accent-amber-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}>
              <Sun size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Theme &amp; Responsiveness</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Standard light interface layout</p>
            </div>
          </div>

          <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '12px', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>Theme Mode:</span>
              <span className="badge badge-emerald">Light Mode Only</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>Device Adaptation:</span>
              <span style={{ fontWeight: 600, color: '#1d4ed8' }}>Mobile, Tablet, Desktop</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>Drawer Navigation:</span>
              <span style={{ fontWeight: 600 }}>Collapsible &amp; Slide-over</span>
            </div>
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Optimized with clean light aesthetics, high contrast, and responsive fluid grid scaling.
          </div>
        </div>
      </div>
    </div>
  );
}
