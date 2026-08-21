import React from 'react';
import { FolderKanban, Users, Calendar, Plus, CheckCircle, Clock } from 'lucide-react';

export default function ProjectList({ projects = [], onOpenNewProjectModal }) {
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Completed':
        return <span className="badge badge-emerald"><CheckCircle size={11} /> Completed</span>;
      case 'In Progress':
        return <span className="badge badge-blue"><Clock size={11} /> In Progress</span>;
      default:
        return <span className="badge badge-amber"><Clock size={11} /> Pending</span>;
    }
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
            Active Projects & Tasks
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Status of active engineering and infrastructure initiatives
          </p>
        </div>

        <button
          onClick={onOpenNewProjectModal}
          className="btn-secondary"
          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
        >
          <Plus size={14} /> New Task
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {projects.map((proj) => (
          <div
            key={proj.id}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
              transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent-primary)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="badge badge-purple" style={{ fontSize: '0.7rem' }}>
                  {proj.category}
                </span>
                {getStatusBadge(proj.status)}
              </div>

              <h4 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                {proj.name}
              </h4>
            </div>

            {/* Progress bar */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Progress</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{proj.progress}%</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                <div style={{
                  width: `${proj.progress}%`,
                  height: '100%',
                  background: proj.progress === 100 ? 'var(--accent-emerald-gradient)' : 'var(--accent-gradient)',
                  borderRadius: 'var(--radius-full)',
                  transition: 'width 0.5s ease',
                }} />
              </div>
            </div>

            {/* Footer info: Members & Due Date */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Users size={14} />
                <span>{proj.members_count || 1} contributors</span>
              </div>

              {proj.due_date && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={14} />
                  <span>{proj.due_date}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
