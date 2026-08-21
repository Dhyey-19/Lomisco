import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import MasterDataPage from './pages/MasterDataPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ProjectsPage from './pages/ProjectsPage';
import ActivityPage from './pages/ActivityPage';
import TeamPage from './pages/TeamPage';
import SettingsPage from './pages/SettingsPage';
import Navbar from './components/Navbar';
import SidebarDrawer from './components/SidebarDrawer';
import QuickActionModal from './components/QuickActionModal';
import ProfileModal from './components/ProfileModal';
import { Zap } from 'lucide-react';

export default function App() {
  const { user, token, loading: authLoading, isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [authView, setAuthView] = useState('login'); // 'login' | 'signup'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobileScreen, setIsMobileScreen] = useState(window.innerWidth <= 768);

  // Modals state
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Dashboard state
  const [dashboardData, setDashboardData] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);

  // Screen resize listener for true responsiveness
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobileScreen(mobile);
      if (!mobile && isMobileOpen) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobileOpen]);

  // Fetch dashboard stats from Express backend
  const fetchDashboardData = useCallback(async () => {
    if (!token) return;
    try {
      setDataLoading(true);
      const res = await fetch('/api/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDashboardData(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setDataLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchDashboardData();
    }
  }, [isAuthenticated, token, fetchDashboardData]);

  // Mark notification as read
  const handleMarkNotificationRead = async (notifId) => {
    try {
      await fetch(`/api/dashboard/notifications/${notifId}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setDashboardData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          notifications: prev.notifications.map(n => n.id === notifId ? { ...n, is_read: 1 } : n)
        };
      });
      addToast('Notification marked as read', 'info');
    } catch (err) {
      console.error('Failed to update notification', err);
    }
  };

  // Callback when a project is created
  const handleProjectCreated = () => {
    fetchDashboardData();
  };

  // Render initial loading spinner while verifying local session
  if (authLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        gap: '16px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          borderRadius: '16px',
          background: 'var(--accent-gradient)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 16px var(--accent-glow)',
          animation: 'pulseGlow 1.5s infinite ease-in-out'
        }}>
          <Zap size={28} color="#fff" />
        </div>
        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          Loading Lomisco Workspace...
        </span>
      </div>
    );
  }

  // If not authenticated, render Login or Signup page
  if (!isAuthenticated) {
    return authView === 'login' ? (
      <LoginPage onNavigateToSignup={() => setAuthView('signup')} />
    ) : (
      <SignupPage onNavigateToLogin={() => setAuthView('login')} />
    );
  }

  // Active view content router
  const renderActiveContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardPage
            dashboardData={dashboardData}
            loading={dataLoading}
            onRefresh={fetchDashboardData}
            onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
            setActiveTab={setActiveTab}
          />
        );
      case 'masters':
        return <MasterDataPage initialTab="account_ledgers" />;
      case 'bill_of_lading':
        return <MasterDataPage initialTab="bill_of_ladings" />;
      case 'analytics':
        return <AnalyticsPage chartData={dashboardData?.analyticsChart} />;
      case 'projects':
        return (
          <ProjectsPage
            projects={dashboardData?.projects || []}
            onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
          />
        );
      case 'activity':
        return <ActivityPage activities={dashboardData?.activities || []} />;
      case 'team':
        return <TeamPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return (
          <DashboardPage
            dashboardData={dashboardData}
            loading={dataLoading}
            onRefresh={fetchDashboardData}
            onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
            setActiveTab={setActiveTab}
          />
        );
    }
  };

  // Compute responsive left margin for main layout
  const getMainMarginLeft = () => {
    if (isMobileScreen) return '0px';
    return isCollapsed ? '78px' : '260px';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Collapsible Sidebar / Drawer Menu */}
      <SidebarDrawer
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        isMobileScreen={isMobileScreen}
      />

      {/* Main Content Layout */}
      <div style={{
        flex: 1,
        marginLeft: getMainMarginLeft(),
        transition: 'margin-left 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        width: isMobileScreen ? '100%' : 'auto',
      }}>
        {/* Top Navbar */}
        <Navbar
          activeTab={activeTab}
          setIsMobileOpen={setIsMobileOpen}
          notifications={dashboardData?.notifications || []}
          onMarkNotificationRead={handleMarkNotificationRead}
          onOpenNewProjectModal={() => setIsNewProjectModalOpen(true)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          isMobileScreen={isMobileScreen}
        />

        {/* Dynamic Responsive Page Container */}
        <main style={{
          flex: 1,
          padding: isMobileScreen ? '16px 12px' : '24px 28px',
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
        }}>
          {renderActiveContent()}
        </main>
      </div>

      {/* Modals */}
      <QuickActionModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        onProjectCreated={handleProjectCreated}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
