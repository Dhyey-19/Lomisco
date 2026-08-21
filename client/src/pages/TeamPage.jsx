import React, { useState } from 'react';
import { Users, UserPlus, Shield, Mail, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function TeamPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [members] = useState([
    {
      id: 1,
      name: user?.full_name || 'Alex Vance',
      username: user?.username || 'admin',
      email: user?.email || 'admin@lomisco.io',
      role: 'Super Admin',
      avatar: user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      status: 'Active',
      joined: '2026-08-01'
    },
    {
      id: 2,
      name: 'Sarah Connor',
      username: 'sarahc',
      email: 'sarah@lomisco.io',
      role: 'Lead Architect',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      status: 'Active',
      joined: '2026-08-05'
    },
    {
      id: 3,
      name: 'Marcus Brody',
      username: 'marcusb',
      email: 'marcus@lomisco.io',
      role: 'Core Developer',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      status: 'Active',
      joined: '2026-08-12'
    }
  ]);

  const handleInvite = () => {
    addToast('Invitation link generated for new local collaborator!', 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.3s ease-out' }}>
      <div className="glass-panel" style={{
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-purple"><Users size={14} /> Team & Permissions</span>
            <span className="badge badge-emerald">3 Active Members</span>
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Workspace Collaborators</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Manage user roles, access control levels, and security permissions.
          </p>
        </div>

        <button onClick={handleInvite} className="btn-primary">
          <UserPlus size={16} /> Invite Team Member
        </button>
      </div>

      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          {members.map((m) => (
            <div
              key={m.id}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <img
                  src={m.avatar}
                  alt={m.name}
                  style={{ width: '48px', height: '48px', borderRadius: '50%', border: '2px solid var(--accent-primary)' }}
                />
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{m.name}</h4>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>@{m.username}</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Mail size={14} />
                  <span>{m.email}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={14} color="#34d399" />
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{m.role}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', fontSize: '0.75rem' }}>
                <span className="badge badge-emerald"><CheckCircle2 size={11} /> {m.status}</span>
                <span style={{ color: 'var(--text-muted)' }}>Joined {m.joined}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
