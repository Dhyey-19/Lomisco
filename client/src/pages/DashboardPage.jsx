import React from 'react';
import { 
  Sparkles, 
  RefreshCw, 
  Database, 
  ShieldCheck, 
  ArrowUpRight,
  ArrowRight,
  Zap,
  Ship,
  Anchor,
  Layers,
  Tag,
  Package,
  Box,
  FileText,
  FileSpreadsheet,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

export default function DashboardPage({ 
  dashboardData, 
  loading, 
  onRefresh, 
  setActiveTab,
  setActiveMasterTable
}) {
  const { user } = useAuth();

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const metrics = [
    { id: 'invoices', label: 'Commercial Invoices', value: 'Active', change: 'Trade Ready', trend: 'up', description: 'Incoterms & Multi-line breakdown', badgeColor: 'blue' },
    { id: 'packing', label: 'Packing Lists', value: 'Active', change: 'Weights/CBM', trend: 'up', description: 'Package & Container breakdown', badgeColor: 'emerald' },
    { id: 'bl', label: 'Bills of Lading', value: 'Active', change: 'Carrier Linked', trend: 'up', description: 'Consignments & Containers', badgeColor: 'purple' },
    { id: 'system', label: 'Database Status', value: 'SQLite Sync', change: '0.18ms', trend: 'neutral', description: 'Persistent local storage', badgeColor: 'slate' }
  ];

  const tradeDocuments = [
    { key: 'invoices', name: 'Commercial Invoices', desc: 'Create and manage import invoices with multi-line commodity rates & Incoterms', icon: FileSpreadsheet, color: '#2563eb', tab: 'invoices' },
    { key: 'packing_lists', name: 'Cargo Packing Lists', desc: 'Detailed cargo packing lists with tare, net, gross weights and CBM volumes', icon: Package, color: '#059669', tab: 'packing_lists' },
    { key: 'bill_of_ladings', name: 'Bills of Lading (B/L)', desc: 'Ocean freight consignment registers, carrier tracking and container allocations', icon: FileText, color: '#7c3aed', tab: 'bill_of_lading' }
  ];

  const masterModules = [
    { key: 'account_groups', name: 'Account Groups', desc: 'Assets, Liabilities, Income & Expenses hierarchy', icon: Layers, tab: 'masters' },
    { key: 'account_ledgers', name: 'Account Ledgers', desc: 'Financial accounts, party ledgers & groups', icon: Users, tab: 'masters' },
    { key: 'item_groups', name: 'Item Groups', desc: 'Commodity groups, products & material categories', icon: Layers, tab: 'masters' },
    { key: 'item_masters', name: 'Commodity Items', desc: 'Item catalog, HS codes, packaging units', icon: Package, tab: 'masters' },
    { key: 'brands', name: 'Brands', desc: 'Product manufacturers, trademarks & brands', icon: Tag, tab: 'masters' },
    { key: 'shipping_lines', name: 'Shipping Lines', desc: 'Ocean carriers, vessel lines & shipping agents', icon: Ship, tab: 'masters' },
    { key: 'port_countries', name: 'Ports & Countries', desc: 'Origin ports, destination terminals & country codes', icon: Anchor, tab: 'masters' },
    { key: 'containers', name: 'Containers', desc: 'Dry Van, Reefer, High Cube container tracking', icon: Box, tab: 'masters' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', animation: 'fadeIn 0.2s ease-out' }}>
      {/* Welcome Banner Card */}
      <div 
        className="glass-panel" 
        style={{
          borderRadius: 'var(--radius-lg)',
          padding: '24px 28px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ maxWidth: '580px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span className="badge badge-emerald">
              <ShieldCheck size={13} /> Active Local Session
            </span>
            <span className="badge badge-blue">
              <Database size={13} /> SQLite Engine
            </span>
          </div>

          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {getTimeGreeting()}, {user?.full_name?.split(' ')[0] || user?.username || 'Admin'}! 👋
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
            Welcome to Lomisco Master Hub. Everything is operating smoothly with your local database engine.
          </p>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        {metrics.map((metric) => (
          <StatCard key={metric.id} metric={metric} />
        ))}
      </div>

      {/* Importer Core Trade Documents Section */}
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '24px', background: '#ffffff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                Importer Trade Documents
              </h3>
              <span className="badge badge-blue">Core Workflow</span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Issue Commercial Invoices, Packing Lists &amp; Ocean Bills of Lading
            </p>
          </div>
          <button
            onClick={() => setActiveTab('invoices')}
            className="btn-secondary"
            style={{ fontSize: '0.8rem', padding: '6px 12px' }}
          >
            Transactions <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {tradeDocuments.map((td) => {
            const Icon = td.icon;
            return (
              <div
                key={td.key}
                onClick={() => setActiveTab(td.tab)}
                style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = td.color;
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: 'var(--radius-md)',
                    background: '#ffffff',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: td.color,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}>
                    <Icon size={20} />
                  </div>
                  <span className="badge badge-emerald">Ready</span>
                </div>

                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {td.name}
                  </h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {td.desc}
                  </p>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: td.color,
                  paddingTop: '8px',
                  borderTop: '1px solid var(--border-subtle)'
                }}>
                  <span>Manage {td.name}</span>
                  <ArrowUpRight size={13} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Master Data Modules Quick Launch Hub */}
      <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '24px', background: '#ffffff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Master Relational Modules
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Quick access to all 7 master catalog tables
            </p>
          </div>
          <button
            onClick={() => setActiveTab('masters')}
            className="btn-secondary"
            style={{ fontSize: '0.8rem', padding: '6px 12px' }}
          >
            View All <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
          {masterModules.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.key}
                onClick={() => {
                  if (m.tab === 'bill_of_lading') {
                    setActiveTab('bill_of_lading');
                  } else {
                    setActiveTab('masters');
                    if (setActiveMasterTable) {
                      setActiveMasterTable(m.key);
                    }
                  }
                }}
                style={{
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-primary)';
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  e.currentTarget.style.background = 'var(--bg-primary)';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: 'var(--radius-sm)',
                    background: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Icon size={19} />
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '0.925rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {m.name}
                  </h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    {m.desc}
                  </p>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--accent-primary)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--border-subtle)'
                }}>
                  <span>Open Table</span>
                  <ArrowRight size={12} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
