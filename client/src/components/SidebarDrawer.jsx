import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Database,
  FileText,
  FileSpreadsheet,
  Users, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  Layers,
  Ship,
  Anchor,
  Package,
  Tag,
  Box,
  ArrowLeftRight,
  LogOut,
  ShieldCheck,
  Zap,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SidebarDrawer({ 
  activeTab, 
  setActiveTab, 
  activeMasterTable = 'account_ledgers',
  setActiveMasterTable,
  isCollapsed, 
  setIsCollapsed, 
  isMobileOpen, 
  setIsMobileOpen,
  isMobileScreen
}) {
  const { user, logout } = useAuth();

  // Accordion open state: only one submenu group can be open at a time
  const [openSubmenu, setOpenSubmenu] = useState(() => {
    if (activeTab === 'masters') return 'masters';
    if (['transactions', 'invoices', 'packing_lists', 'bill_of_lading'].includes(activeTab)) return 'transactions';
    return 'masters';
  });

  // Automatically sync open submenu and close other submenus on tab change
  useEffect(() => {
    if (activeTab === 'masters') {
      setOpenSubmenu('masters');
    } else if (['transactions', 'invoices', 'packing_lists', 'bill_of_lading'].includes(activeTab)) {
      setOpenSubmenu('transactions');
    }
  }, [activeTab]);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'masters', label: 'Masters', icon: Database, badge: null },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight, badge: null },
    { id: 'team', label: 'Team & Roles', icon: Users, badge: null },
    { id: 'settings', label: 'Settings', icon: Settings, badge: null },
  ];

  const masterSubMenus = [
    { key: 'account_groups', label: 'Account Groups', icon: Layers },
    { key: 'account_ledgers', label: 'Account Ledgers', icon: Users },
    { key: 'item_groups', label: 'Item Groups', icon: Layers },
    { key: 'item_masters', label: 'Commodity Items', icon: Package },
    { key: 'brands', label: 'Brands', icon: Tag },
    { key: 'shipping_lines', label: 'Shipping Lines', icon: Ship },
    { key: 'port_countries', label: 'Ports & Countries', icon: Anchor },
    { key: 'containers', label: 'Containers', icon: Box },
  ];

  const transactionSubMenus = [
    { key: 'invoices', label: 'Commercial Invoices', icon: FileSpreadsheet },
    { key: 'packing_lists', label: 'Packing Lists', icon: Package },
    { key: 'bill_of_lading', label: 'Bills of Lading', icon: FileText }
  ];

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    if (isMobileScreen) {
      setIsMobileOpen(false);
    }
  };

  const handleMasterSubClick = (subKey, e) => {
    e.stopPropagation();
    setActiveTab('masters');
    if (setActiveMasterTable) {
      setActiveMasterTable(subKey);
    }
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
                background: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
              }}>
                <Zap size={18} fill="#ffffff" />
              </div>
              
              {(!isCollapsed || isMobileScreen) && (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
                      Lomisco
                    </span>
                    <span className="badge badge-blue" style={{ padding: '1px 6px', fontSize: '0.65rem' }}>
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
              const isMasterItem = item.id === 'masters';
              const isTransactionItem = item.id === 'transactions';
              const isActive = isTransactionItem 
                ? (activeTab === 'transactions' || activeTab === 'invoices' || activeTab === 'packing_lists' || activeTab === 'bill_of_lading') 
                : activeTab === item.id;
              const showText = !isCollapsed || isMobileScreen;

              const isMastersOpen = openSubmenu === 'masters';
              const isTransactionsOpen = openSubmenu === 'transactions';

              return (
                <React.Fragment key={item.id}>
                  <button
                    onClick={() => {
                      if (isMasterItem) {
                        if (showText) {
                          setOpenSubmenu(prev => (prev === 'masters' ? null : 'masters'));
                        }
                        handleNavClick(item.id);
                      } else if (isTransactionItem) {
                        if (showText) {
                          setOpenSubmenu(prev => (prev === 'transactions' ? null : 'transactions'));
                        }
                        handleNavClick('invoices');
                      } else {
                        handleNavClick(item.id);
                      }
                    }}
                    title={!showText ? item.label : undefined}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: showText ? 'space-between' : 'center',
                      width: '100%',
                      padding: showText ? '9px 12px' : '10px 0',
                      borderRadius: 'var(--radius-md)',
                      border: 'none',
                      background: isActive ? 'var(--accent-surface)' : 'transparent',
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

                    {showText && isMasterItem && (
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenSubmenu(prev => (prev === 'masters' ? null : 'masters'));
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '2px',
                          borderRadius: 'var(--radius-sm)',
                          color: 'var(--text-muted)'
                        }}
                      >
                        {isMastersOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </div>
                    )}

                    {showText && isTransactionItem && (
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenSubmenu(prev => (prev === 'transactions' ? null : 'transactions'));
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '2px',
                          borderRadius: 'var(--radius-sm)',
                          color: 'var(--text-muted)'
                        }}
                      >
                        {isTransactionsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </div>
                    )}

                    {showText && item.badge && !isMasterItem && !isTransactionItem && (
                      <span 
                        className={`badge ${item.badge === 'Live' ? 'badge-emerald' : 'badge-slate'}`}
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

                  {/* Submenu for Master Tables */}
                  {isMasterItem && isMastersOpen && showText && (
                    <div style={{
                      margin: '2px 0 6px 14px',
                      paddingLeft: '10px',
                      borderLeft: '1.5px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px'
                    }}>
                      {masterSubMenus.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive = activeTab === 'masters' && activeMasterTable === sub.key;

                        return (
                          <button
                            key={sub.key}
                            onClick={(e) => handleMasterSubClick(sub.key, e)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              width: '100%',
                              padding: '6px 10px',
                              borderRadius: 'var(--radius-sm)',
                              border: 'none',
                              background: isSubActive ? 'var(--accent-surface)' : 'transparent',
                              color: isSubActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                              fontWeight: isSubActive ? 600 : 400,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              transition: 'all var(--transition-fast)',
                              outline: 'none',
                              textAlign: 'left'
                            }}
                            onMouseEnter={(e) => {
                              if (!isSubActive) {
                                e.currentTarget.style.background = 'var(--bg-elevated)';
                                e.currentTarget.style.color = 'var(--text-primary)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSubActive) {
                                e.currentTarget.style.background = 'transparent';
                                e.currentTarget.style.color = 'var(--text-secondary)';
                              }
                            }}
                          >
                            <SubIcon size={14} color={isSubActive ? 'var(--accent-primary)' : 'currentColor'} />
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {sub.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Submenu for Transactions */}
                  {isTransactionItem && isTransactionsOpen && showText && (
                    <div style={{
                      margin: '2px 0 6px 14px',
                      paddingLeft: '10px',
                      borderLeft: '1.5px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px'
                    }}>
                      {transactionSubMenus.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive = activeTab === sub.key;

                        return (
                          <button
                            key={sub.key}
                            onClick={() => handleNavClick(sub.key)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              width: '100%',
                              padding: '6px 10px',
                              borderRadius: 'var(--radius-sm)',
                              border: 'none',
                              background: isSubActive ? 'var(--accent-surface)' : 'transparent',
                              color: isSubActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                              fontWeight: isSubActive ? 600 : 400,
                              fontSize: '0.8rem',
                              cursor: 'pointer',
                              transition: 'all var(--transition-fast)',
                              outline: 'none',
                              textAlign: 'left'
                            }}
                            onMouseEnter={(e) => {
                              if (!isSubActive) {
                                e.currentTarget.style.background = 'var(--bg-elevated)';
                                e.currentTarget.style.color = 'var(--text-primary)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSubActive) {
                                e.currentTarget.style.background = 'transparent';
                                e.currentTarget.style.color = 'var(--text-secondary)';
                              }
                            }}
                          >
                            <SubIcon size={14} color={isSubActive ? 'var(--accent-primary)' : 'currentColor'} />
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {sub.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </React.Fragment>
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
