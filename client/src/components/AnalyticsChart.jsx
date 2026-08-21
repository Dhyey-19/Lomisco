import React, { useState } from 'react';
import { BarChart3, TrendingUp, Sparkles } from 'lucide-react';

export default function AnalyticsChart({ chartData = [] }) {
  const [activeMetric, setActiveMetric] = useState('requests');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const data = chartData.length > 0 ? chartData : [
    { day: 'Mon', requests: 1240, activeUsers: 45, latency: 12 },
    { day: 'Tue', requests: 1980, activeUsers: 68, latency: 15 },
    { day: 'Wed', requests: 2450, activeUsers: 84, latency: 11 },
    { day: 'Thu', requests: 3100, activeUsers: 110, latency: 14 },
    { day: 'Fri', requests: 4200, activeUsers: 145, latency: 9 },
    { day: 'Sat', requests: 3600, activeUsers: 122, latency: 10 },
    { day: 'Sun', requests: 2900, activeUsers: 95, latency: 11 }
  ];

  const maxValue = Math.max(...data.map(d => d[activeMetric])) * 1.15;
  const chartHeight = 200;
  const chartWidth = 600;
  const paddingX = 40;
  const paddingY = 20;

  // Calculate coordinates for SVG points
  const points = data.map((d, index) => {
    const x = paddingX + (index / (data.length - 1)) * (chartWidth - paddingX * 2);
    const y = chartHeight - paddingY - (d[activeMetric] / maxValue) * (chartHeight - paddingY * 2);
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, point, index) => {
    if (index === 0) return `M ${point.x},${point.y}`;
    // Smooth bezier curve
    const prev = points[index - 1];
    const cpX1 = prev.x + (point.x - prev.x) / 2;
    const cpY1 = prev.y;
    const cpX2 = prev.x + (point.x - prev.x) / 2;
    const cpY2 = point.y;
    return `${acc} C ${cpX1},${cpY1} ${cpX2},${cpY2} ${point.x},${point.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x},${chartHeight - paddingY} L ${points[0].x},${chartHeight - paddingY} Z`;

  return (
    <div className="glass-panel" style={{
      borderRadius: 'var(--radius-lg)',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}>
      {/* Chart Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Traffic & Performance Dynamics
            </h3>
            <span className="badge badge-emerald">
              <Sparkles size={11} /> Real-time
            </span>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            System throughput and local concurrent requests overview
          </p>
        </div>

        {/* Metric Selector Tabs */}
        <div style={{
          display: 'flex',
          background: 'var(--bg-elevated)',
          padding: '3px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          gap: '2px'
        }}>
          <button
            onClick={() => setActiveMetric('requests')}
            style={{
              background: activeMetric === 'requests' ? 'var(--accent-primary)' : 'transparent',
              color: activeMetric === 'requests' ? '#ffffff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 12px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            API Requests
          </button>
          <button
            onClick={() => setActiveMetric('activeUsers')}
            style={{
              background: activeMetric === 'activeUsers' ? 'var(--accent-primary)' : 'transparent',
              color: activeMetric === 'activeUsers' ? '#ffffff' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 12px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            Active Users
          </button>
        </div>
      </div>

      {/* SVG Chart */}
      <div style={{ position: 'relative', width: '100%', height: `${chartHeight}px` }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>

          {/* Background grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = paddingY + ratio * (chartHeight - paddingY * 2);
            return (
              <line
                key={i}
                x1={paddingX}
                y1={y}
                x2={chartWidth - paddingX}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            );
          })}

          {/* Area Fill */}
          <path d={areaD} fill="url(#chartGradient)" />

          {/* Main Trend Line */}
          <path
            d={pathD}
            fill="none"
            stroke="url(#strokeGradient)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Interactive Data Points */}
          {points.map((point, index) => {
            const isHovered = hoveredPoint && hoveredPoint.day === point.day;

            return (
              <g key={index}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isHovered ? 7 : 4.5}
                  fill={isHovered ? '#ec4899' : '#6366f1'}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  style={{ transition: 'all 0.2s ease', cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredPoint(point)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
                
                {/* Day Labels */}
                <text
                  x={point.x}
                  y={chartHeight}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="10"
                  fontWeight="600"
                >
                  {point.day}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Floating Tooltip */}
        {hoveredPoint && (
          <div style={{
            position: 'absolute',
            left: `${(hoveredPoint.x / chartWidth) * 100}%`,
            top: `${(hoveredPoint.y / chartHeight) * 100}%`,
            transform: 'translate(-50%, -120%)',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 12px',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            zIndex: 10,
            animation: 'fadeIn 0.15s ease-out forwards',
          }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {hoveredPoint.day}: {hoveredPoint[activeMetric].toLocaleString()} {activeMetric === 'requests' ? 'requests' : 'users'}
            </span>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
              Avg Latency: {hoveredPoint.latency}ms
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
