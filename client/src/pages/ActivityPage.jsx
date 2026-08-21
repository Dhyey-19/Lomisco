import React, { useState } from 'react';
import { Activity, Shield, FolderKanban, Terminal, Search, Filter } from 'lucide-react';
import ActivityTable from '../components/ActivityTable';

export default function ActivityPage({ activities = [] }) {
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = activities.filter(a => {
    const matchesType = filterType === 'all' || a.type === filterType;
    const matchesSearch = !search || a.title.toLowerCase().includes(search.toLowerCase()) || (a.description && a.description.toLowerCase().includes(search.toLowerCase()));
    return matchesType && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.3s ease-out' }}>
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <span className="badge badge-purple"><Activity size={14} /> Audit Engine</span>
          <span className="badge badge-emerald">{activities.length} Recorded Logs</span>
        </div>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Audit Trail & Security Logs</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Chronological record of authentication events, project updates, and database actions.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div style={{
          display: 'flex',
          background: 'var(--bg-elevated)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          gap: '4px'
        }}>
          {['all', 'auth', 'project', 'system', 'security'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              style={{
                background: filterType === t ? 'var(--accent-primary)' : 'transparent',
                color: filterType === t ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                padding: '6px 14px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                textTransform: 'capitalize',
                transition: 'all var(--transition-fast)'
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: '260px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search audit trail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ paddingLeft: '36px', paddingRight: '12px', fontSize: '0.85rem' }}
          />
        </div>
      </div>

      <ActivityTable activities={filtered} />
    </div>
  );
}
