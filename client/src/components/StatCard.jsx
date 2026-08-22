import React from 'react';
import { TrendingUp, TrendingDown, Users, Activity, Database, Server, Zap, FileText } from 'lucide-react';

const iconMap = {
  users: Users,
  sessions: Activity,
  masters: Database,
  bl: FileText,
  system: Server
};

export default function StatCard({ metric }) {
  const IconComponent = iconMap[metric.id] || Zap;

  const getColorConfig = (id) => {
    switch (id) {
      case 'users': 
        return { bg: '#2563eb', light: '#eff6ff', text: '#1d4ed8' };
      case 'sessions': 
        return { bg: '#0284c7', light: '#f0f9ff', text: '#0369a1' };
      case 'masters': 
      case 'bl':
        return { bg: '#059669', light: '#ecfdf5', text: '#047857' };
      default: 
        return { bg: '#475569', light: '#f1f5f9', text: '#334155' };
    }
  };

  const colors = getColorConfig(metric.id);

  return (
    <div 
      className="glass-panel"
      style={{
        borderRadius: 'var(--radius-lg)',
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast)',
        cursor: 'default',
        background: '#ffffff',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
        e.currentTarget.style.borderColor = '#cbd5e1';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        e.currentTarget.style.borderColor = 'var(--border-subtle)';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {metric.label}
        </span>
        <div style={{
          width: '38px',
          height: '38px',
          borderRadius: 'var(--radius-md)',
          background: colors.light,
          border: `1px solid ${colors.light}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: colors.bg,
        }}>
          <IconComponent size={19} />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
        <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
          {metric.value}
        </h3>

        <span className={`badge badge-${metric.badgeColor || 'emerald'}`}>
          {metric.trend === 'up' ? <TrendingUp size={12} /> : metric.trend === 'down' ? <TrendingDown size={12} /> : null}
          {metric.change}
        </span>
      </div>

      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
        {metric.description}
      </p>
    </div>
  );
}
