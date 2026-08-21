import React from 'react';
import { TrendingUp, TrendingDown, Users, Activity, FolderKanban, Server, Zap } from 'lucide-react';

const iconMap = {
  users: Users,
  sessions: Activity,
  projects: FolderKanban,
  system: Server
};

export default function StatCard({ metric }) {
  const IconComponent = iconMap[metric.id] || Zap;

  const getGradient = (id) => {
    switch (id) {
      case 'users': return 'var(--accent-gradient)';
      case 'sessions': return 'var(--accent-cyan-gradient)';
      case 'projects': return 'var(--accent-emerald-gradient)';
      default: return 'var(--accent-amber-gradient)';
    }
  };

  return (
    <div 
      className="glass-panel"
      style={{
        borderRadius: 'var(--radius-lg)',
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform var(--transition-normal), box-shadow var(--transition-normal)',
        cursor: 'default',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
      }}
    >
      {/* Subtle background glow circle */}
      <div style={{
        position: 'absolute',
        top: '-20px',
        right: '-20px',
        width: '90px',
        height: '90px',
        borderRadius: '50%',
        background: getGradient(metric.id),
        opacity: 0.15,
        filter: 'blur(20px)',
        pointerEvents: 'none'
      }} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {metric.label}
        </span>
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: 'var(--radius-md)',
          background: getGradient(metric.id),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <IconComponent size={20} />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
        <h3 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
          {metric.value}
        </h3>

        <span className={`badge badge-${metric.badgeColor || 'emerald'}`}>
          {metric.trend === 'up' ? <TrendingUp size={13} /> : metric.trend === 'down' ? <TrendingDown size={13} /> : null}
          {metric.change}
        </span>
      </div>

      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
        {metric.description}
      </p>
    </div>
  );
}
