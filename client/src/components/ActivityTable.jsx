import React from 'react';
import { Activity, Shield, FolderKanban, CheckCircle2, Clock, Terminal } from 'lucide-react';

export default function ActivityTable({ activities = [] }) {
  const getCategoryBadge = (type) => {
    switch (type) {
      case 'auth':
        return <span className="badge badge-purple">Auth</span>;
      case 'project':
        return <span className="badge badge-blue">Project</span>;
      case 'security':
        return <span className="badge badge-rose">Security</span>;
      case 'system':
        return <span className="badge badge-amber">System</span>;
      default:
        return <span className="badge badge-emerald">Activity</span>;
    }
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return 'Just now';
    const d = new Date(timeStr);
    return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="glass-panel" style={{
      borderRadius: 'var(--radius-lg)',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Recent Activity Logs
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Audit trail of user sessions, project modifications, and local events
          </p>
        </div>
        <span className="badge badge-blue">
          {activities.length} Recorded
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '10px 12px' }}>Event</th>
              <th style={{ padding: '10px 12px' }}>Type</th>
              <th style={{ padding: '10px 12px' }}>Description</th>
              <th style={{ padding: '10px 12px' }}>Status</th>
              <th style={{ padding: '10px 12px', textAlign: 'right' }}>Time</th>
            </tr>
          </thead>
          <tbody>
            {activities.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No activities recorded yet.
                </td>
              </tr>
            ) : (
              activities.map((act) => (
                <tr 
                  key={act.id} 
                  style={{ 
                    borderBottom: '1px solid var(--border-subtle)',
                    transition: 'background var(--transition-fast)',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: 'var(--bg-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--accent-primary)',
                      }}>
                        {act.type === 'auth' ? <Shield size={16} /> :
                         act.type === 'project' ? <FolderKanban size={16} /> :
                         <Terminal size={16} />}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                        {act.title}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '12px' }}>
                    {getCategoryBadge(act.type)}
                  </td>
                  <td style={{ padding: '12px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {act.description}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', color: '#34d399' }}>
                      <CheckCircle2 size={13} /> {act.status || 'Success'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'right', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {formatTime(act.timestamp)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
