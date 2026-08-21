import React from 'react';
import { 
  LayoutDashboard, 
  Database,
  FileText,
  BarChart3, 
  FolderKanban, 
  Activity, 
  Users, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  LogOut,
  ShieldCheck,
  Zap,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SidebarDrawer({ 
  activeTab, 
  setActiveTab, 
  isCollapsed, 
  setIsCollapsed, 
  isMobileOpen, 
  setIsMobileOpen,
  isMobileScreen
}) {
  const { user, logout } = useAuth();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'masters', label: 'Master Tables', icon: Database, badge: '8' },
    { id: 'bill_of_lading', label: 'Bills of Lading', icon: FileText, badge: '8.1' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, badge: 'Live' },
    { id: 'projects', label: 'Projects', icon: FolderKanban, badge: null },
    { id: 'activity', label: 'Activity Logs', icon: Activity, badge: null },
    { id: 'team', label: 'Team & Roles', icon: Users, badge: null },
    { id: 'settings', label: 'Settings', icon: Settings, badge: null },
  ];

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    if (isMobileScreen) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileScreen && isMobileOpen && (
        <div 
          onClick={() => setIsMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            zIndex: 999,
            transition: 'opacity 0.25s ease',
          }}
        />
      )}

      {/* Drawer Container */}
      <aside 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: isMobileScreen ? '270px' : (isCollapsed ? '78px' : '260px'),
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border-subtle)',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          transform: isMobileScreen 
            ? (isMobileOpen ? 'translateX(0)' : 'translateX(-100%)') 
            : 'translateX(0)',
          boxShadow: isMobileScreen && isMobileOpen ? 'var(--shadow-lg)' : 'none',
        }}
      >
        {/* Top Header / Branding */}
        <div>
          <div style={{
            height: '66px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: (isCollapsed && !isMobileScreen) ? 'center' : 'space-between',
            padding: (isCollapsed && !isMobileScreen) ? '0' : '0 18px',
            borderBottom: '1px solid var(--border-subtle)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
              <div style={{
                width: '36px',
                height: '36px',
                minWidth: '36px',
                borderRadius: '10px',
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px var(--accent-glow)',
              }}>
                <Zap size={18} fill="#ffffff" />
              </div>
              
              {(!isCollapsed || isMobileScreen) && (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
                      Lomisco
                    </span>
                    <span className="badge badge-purple" style={{ padding: '1px 6px', fontSize: '0.65rem' }}>
                      v1.0
                    </span>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Freight &amp; Master Hub
                  </span>
                </div>
              )}
            </div>

            {/* Mobile Close Button / Desktop Collapse Toggle */}
            {isMobileScreen ? (
              <button
                onClick={() => setIsMobileOpen(false)}
                className="btn-ghost"
                style={{ padding: '6px', borderRadius: 'var(--radius-sm)' }}
                title="Close drawer"
              >
                <X size={18} />
              </button>
            ) : (
              !isCollapsed && (
                <button
                  onClick={() => setIsCollapsed(true)}
                  title="Collapse sidebar"
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-secondary)',
                    width: '28px',
                    height: '28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
              )
            )}
          </div>

          {/* Desktop Collapsed Expand Button */}
          {isCollapsed && !isMobileScreen && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px 0' }}>
              <button
                onClick={() => setIsCollapsed(false)}
                title="Expand sidebar"
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--text-secondary)',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* Navigation Section */}
          <nav style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {(!isCollapsed || isMobileScreen) && (
              <span style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-muted)',
                padding: '0 10px 6px 10px',
              }}>
                Main Navigation
              </span>
            )}

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const showText = !isCollapsed || isMobileScreen;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  title={!showText ? item.label : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: showText ? 'space-between' : 'center',
                    width: '100%',
                    padding: showText ? '9px 12px' : '10px 0',
                    borderRadius: 'var(--radius-md)',
                    border: 'none',
                    background: isActive ? 'var(--accent-glow)' : 'transparent',
                    color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'all var(--transition-fast)',
                    outline: 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'var(--bg-elevated)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Icon size={18} color={isActive ? 'var(--accent-primary)' : 'currentColor'} />
                    {showText && <span>{item.label}</span>}
                  </div>

                  {showText && item.badge && (
                    <span 
                      className={`badge ${item.badge === 'Live' ? 'badge-emerald' : item.badge === '8.1' ? 'badge-amber' : 'badge-purple'}`}
                      style={{ fontSize: '0.68rem', padding: '1px 6px' }}
                    >
                      {item.badge}
                    </span>
                  )}

                  {isActive && (
                    <div style={{
                      position: 'absolute',
                      left: 0,
                      top: '20%',
                      bottom: '20%',
                      width: '3px',
                      borderRadius: '0 4px 4px 0',
                      background: 'var(--accent-primary)',
                    }} />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile Section */}
        <div style={{
          padding: '12px 10px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--bg-card)',
        }}>
          {(isCollapsed && !isMobileScreen) ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <img
                src={user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=admin'}
                alt={user?.full_name || 'User'}
                style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid var(--accent-primary)' }}
              />
              <button
                onClick={logout}
                title="Log Out"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--badge-rose-text)',
                  cursor: 'pointer',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                <img
                  src={user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=admin'}
                  alt={user?.full_name || 'User'}
                  style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid var(--accent-primary)' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  <span style={{
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {user?.full_name || user?.username || 'Alex Vance'}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldCheck size={12} color="#059669" />
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {user?.role || 'Admin'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={logout}
                title="Log Out"
                style={{
                  background: 'var(--badge-rose-bg)',
                  border: '1px solid rgba(225, 29, 72, 0.2)',
                  color: 'var(--badge-rose-text)',
                  borderRadius: 'var(--radius-sm)',
                  width: '30px',
                  height: '30px',
                  minWidth: '30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <LogOut size={14} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
