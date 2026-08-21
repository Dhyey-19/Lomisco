import React, { useState } from 'react';
import { FolderKanban, Plus, Search, Filter, Calendar, Users, CheckCircle2, Clock } from 'lucide-react';
import ProjectList from '../components/ProjectList';

export default function ProjectsPage({ projects = [], onOpenNewProjectModal }) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filteredProjects = projects.filter(p => {
    const matchesFilter = filter === 'All' || p.status === filter;
    const matchesSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Page Header */}
      <div className="glass-panel" style={{
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-purple"><FolderKanban size={14} /> Workspaces</span>
            <span className="badge badge-blue">{projects.length} Total Projects</span>
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Engineering & Task Initiatives</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Track progress, contributors, and completion milestones stored in your local SQLite engine.
          </p>
        </div>

        <button onClick={onOpenNewProjectModal} className="btn-primary">
          <Plus size={16} /> New Workspace Task
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
      }}>
        {/* Filter Buttons */}
        <div style={{
          display: 'flex',
          background: 'var(--bg-elevated)',
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          gap: '4px'
        }}>
          {['All', 'In Progress', 'Completed', 'Pending'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              style={{
                background: filter === st ? 'var(--accent-primary)' : 'transparent',
                color: filter === st ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                padding: '6px 14px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)'
              }}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div style={{ position: 'relative', width: '260px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Filter projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ paddingLeft: '36px', paddingRight: '12px', fontSize: '0.85rem' }}
          />
        </div>
      </div>

      {/* Project Cards */}
      <ProjectList projects={filteredProjects} onOpenNewProjectModal={onOpenNewProjectModal} />
    </div>
  );
}
