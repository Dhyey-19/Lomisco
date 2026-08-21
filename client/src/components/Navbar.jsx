import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Search, 
  Bell, 
  Plus, 
  ChevronDown, 
  Check, 
  User, 
  Settings, 
  LogOut,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ 
  activeTab, 
  setIsMobileOpen, 
  notifications = [], 
  onMarkNotificationRead,
  onOpenNewProjectModal,
  onOpenProfileModal,
  isMobileScreen
}) {
  const { user, logout } = useAuth();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'Dashboard';
      case 'masters': return 'Master Tables';
      case 'bill_of_lading': return 'Bills of Lading';
      case 'analytics': return 'Analytics';
      case 'projects': return 'Projects';
      case 'activity': return 'Audit Logs';
      case 'team': return 'Team';
      case 'settings': return 'Settings';
      default: return 'Lomisco';
    }
  };

  return (
    <header style={{
      height: '66px',
      position: 'sticky',
      top: 0,
      zIndex: 800,
      background: 'var(--bg-glass)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border-subtle)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: isMobileScreen ? '0 12px' : '0 24px',
      transition: 'all var(--transition-normal)',
    }}>
      {/* Left section: Drawer Toggle + Page Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {isMobileScreen && (
          <button
            onClick={() => setIsMobileOpen(prev => !prev)}
            className="btn-ghost"
            style={{
              display: 'inline-flex',
              padding: '7px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
            }}
            title="Open Navigation Menu"
          >
            <Menu size={18} />
          </button>
        )}

        <div style={{ overflow: 'hidden' }}>
          <h1 style={{ 
            fontSize: isMobileScreen ? '1.05rem' : '1.2rem', 
            fontWeight: 800, 
            letterSpacing: '-0.02em', 
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {getPageTitle()}
          </h1>
        </div>
      </div>

      {/* Center section: Global Search (Hidden on small mobile screens) */}
      {!isMobileScreen && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          maxWidth: '300px',
          width: '100%',
          margin: '0 16px',
        }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search records, BLs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '7px 34px 7px 34px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.825rem',
              color: 'var(--text-primary)',
              outline: 'none',
              transition: 'all var(--transition-fast)'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = 'var(--accent-primary)';
              e.target.style.background = '#ffffff';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'var(--border-subtle)';
              e.target.style.background = 'var(--bg-elevated)';
            }}
          />
        </div>
      )}

      {/* Right section: Quick action + Notifications + User profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* Quick New Project Button */}
        <button
          onClick={onOpenNewProjectModal}
          className="btn-primary"
          style={{ padding: isMobileScreen ? '6px 10px' : '7px 14px', fontSize: '0.8rem' }}
        >
          <Plus size={15} />
          {!isMobileScreen && <span>New Task</span>}
        </button>

        {/* Notifications Bell Dropdown */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            onClick={() => setShowNotifications(prev => !prev)}
            className="btn-ghost"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              color: 'var(--text-secondary)'
            }}
            title="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '6px',
                right: '6px',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: '#e11d48',
                boxShadow: '0 0 6px #e11d48'
              }} />
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="glass-dropdown animate-fade-in" style={{
              position: 'absolute',
              right: 0,
              top: '46px',
              width: isMobileScreen ? '290px' : '330px',
              padding: '14px',
              zIndex: 1000,
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '10px',
                paddingBottom: '6px',
                borderBottom: '1px solid var(--border-subtle)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="badge badge-rose" style={{ fontSize: '0.65rem' }}>
                      {unreadCount} new
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '260px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    No notifications right now.
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div
                      key={notif.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        background: notif.is_read ? 'transparent' : 'rgba(79, 70, 229, 0.05)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                          {notif.title}
                        </span>
                        {!notif.is_read && onMarkNotificationRead && (
                          <button
                            onClick={() => onMarkNotificationRead(notif.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--accent-primary)',
                              fontSize: '0.68rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '2px'
                            }}
                          >
                            <Check size={11} /> Mark Read
                          </button>
                        )}
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        {notif.message}
                      </p>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                        {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar Dropdown */}
        <div style={{ position: 'relative' }} ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(prev => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-full)',
              padding: '3px 8px 3px 3px',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            <img
              src={user?.avatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=admin'}
              alt={user?.full_name || 'Avatar'}
              style={{ width: '26px', height: '26px', borderRadius: '50%' }}
            />
            {!isMobileScreen && (
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', maxWidth: '90px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.full_name?.split(' ')[0] || user?.username || 'Admin'}
              </span>
            )}
            <ChevronDown size={13} color="var(--text-muted)" />
          </button>

          {/* Profile Dropdown Menu */}
          {showUserMenu && (
            <div className="glass-dropdown animate-fade-in" style={{
              position: 'absolute',
              right: 0,
              top: '46px',
              width: '230px',
              padding: '6px',
              zIndex: 1000,
            }}>
              <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)' }}>
                <p style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                  {user?.full_name || 'Admin'}
                </p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {user?.email || 'admin@lomisco.io'}
                </p>
                <div style={{ marginTop: '4px' }}>
                  <span className="badge badge-emerald" style={{ fontSize: '0.65rem' }}>
                    {user?.role || 'Administrator'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', padding: '4px 0' }}>
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    if (onOpenProfileModal) onOpenProfileModal();
                  }}
                  className="btn-ghost"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    padding: '7px 10px',
                    fontSize: '0.8rem'
                  }}
                >
                  <User size={14} /> My Profile
                </button>

                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    if (onOpenProfileModal) onOpenProfileModal();
                  }}
                  className="btn-ghost"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    padding: '7px 10px',
                    fontSize: '0.8rem'
                  }}
                >
                  <Settings size={14} /> Account Settings
                </button>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '4px' }}>
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 10px',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--badge-rose-text)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'background var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'var(--badge-rose-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
