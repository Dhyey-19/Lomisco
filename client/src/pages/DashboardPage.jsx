import React from 'react';
import { 
  Sparkles, 
  RefreshCw, 
  Database, 
  ShieldCheck, 
  ArrowUpRight,
  Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import AnalyticsChart from '../components/AnalyticsChart';
import ProjectList from '../components/ProjectList';
import ActivityTable from '../components/ActivityTable';

export default function DashboardPage({ 
  dashboardData, 
  loading, 
  onRefresh, 
  onOpenNewProjectModal,
  setActiveTab
}) {
  const { user } = useAuth();

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const metrics = dashboardData?.metrics || [
    { id: 'users', label: 'Total Registered Users', value: '1', change: '+100%', trend: 'up', description: 'Local SQLite Users', badgeColor: 'emerald' },
    { id: 'sessions', label: 'Active Sessions', value: '1', change: 'Online', trend: 'up', description: 'JWT Verified', badgeColor: 'blue' },
    { id: 'projects', label: 'Active Workspaces', value: '4', change: '85% Done', trend: 'up', description: '4 tracked tasks', badgeColor: 'purple' },
    { id: 'system', label: 'System Engine', value: 'SQLite Sync', change: '0.2ms', trend: 'neutral', description: 'Zero lag local storage', badgeColor: 'amber' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Welcome Banner Card with Clean Light Gradient */}
      <div 
        className="glass-panel" 
        style={{
          borderRadius: 'var(--radius-lg)',
          padding: '24px 28px',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{
          position: 'absolute',
          right: '-40px',
          top: '-40px',
          width: '180px',
          height: '180px',
          borderRadius: '50%',
          background: 'var(--accent-gradient)',
          opacity: 0.08,
          filter: 'blur(40px)',
          pointerEvents: 'none'
        }} />

        <div style={{ zIndex: 1, maxWidth: '580px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span className="badge badge-emerald">
              <ShieldCheck size={13} /> Active Local Session
            </span>
            <span className="badge badge-purple">
              <Database size={13} /> SQLite Engine
            </span>
          </div>

          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {getTimeGreeting()}, {user?.full_name?.split(' ')[0] || user?.username || 'Admin'}! 👋
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
            Welcome to Lomisco workspace. Everything is operating smoothly with your local database engine.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', zIndex: 1, flexWrap: 'wrap' }}>
          <button
            onClick={onRefresh}
            className="btn-secondary"
            style={{ fontSize: '0.825rem' }}
            title="Refresh latest stats"
          >
            <RefreshCw size={14} className={loading ? 'pulse-glow' : ''} />
            <span>Sync Data</span>
          </button>
          
          <button
            onClick={() => setActiveTab('masters')}
            className="btn-primary"
            style={{ fontSize: '0.825rem' }}
          >
            <span>Master Tables</span>
            <ArrowUpRight size={15} />
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        {metrics.map((metric) => (
          <StatCard key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Main Grid: Interactive Chart & Active Projects */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <AnalyticsChart chartData={dashboardData?.analyticsChart} />
        <ProjectList 
          projects={dashboardData?.projects || []} 
          onOpenNewProjectModal={onOpenNewProjectModal} 
        />
      </div>

      {/* Activity Logs Table */}
      <ActivityTable activities={dashboardData?.activities || []} />
    </div>
  );
}
