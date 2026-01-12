import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { FolderOpen, Activity, HardDrive } from 'lucide-react';

function FolderBreakdownChart({ breakdown, isLoading, scanStartTime }) {
  const [elapsedTime, setElapsedTime] = useState(0);
  
  useEffect(() => {
    if (!isLoading || !scanStartTime) return;
    
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - scanStartTime) / 1000));
    }, 100);
    
    return () => clearInterval(interval);
  }, [isLoading, scanStartTime]);
  
  if (!breakdown || Object.keys(breakdown).length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Storage by Folder</h2>
          <div className="card-icon">
            <FolderOpen size={24} color="white" />
          </div>
        </div>
        <div style={{ 
          padding: '1.5rem', 
          background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)',
          borderRadius: '8px',
          fontFamily: 'Monaco, Courier, monospace',
          fontSize: '0.85rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: '#00ff00' }}>
            <Activity size={16} className="spin" />
            <span style={{ fontWeight: '600' }}>⚡ Scanning Folders... ({elapsedTime}s)</span>
          </div>
          <div style={{ color: '#00dd00', lineHeight: '1.8' }}>
            <div>📂 Scanning: /Applications</div>
            <div>📂 Scanning: ~/Downloads</div>
            <div>📂 Scanning: ~/Desktop</div>
            <div>📂 Scanning: ~/Documents</div>
            <div>📂 Scanning: ~/Pictures</div>
            <div>📂 Scanning: ~/Movies</div>
            <div>📂 Scanning: ~/Music</div>
            <div style={{ marginTop: '1rem', color: '#ffaa00' }}>
              ⏱️ Elapsed: {elapsedTime}s | Using fast du command
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Convert breakdown to chart data
  const data = Object.entries(breakdown)
    .map(([name, info]) => ({
      name: name.length > 15 ? name.substring(0, 15) + '...' : name,
      value: parseFloat((info.size_bytes / (1024 * 1024 * 1024)).toFixed(2)),
      displaySize: `${info.size_value} ${info.size_unit}`,
      percent: info.percent,
      fileCount: info.file_count
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 15); // Show top 15 folders

  const COLORS = [
    '#667eea', // Applications - purple
    '#f59e0b', // System - orange
    '#10b981', // Library - green
    '#3b82f6', // Users - blue
    '#8b5cf6', // Downloads - violet
    '#ec4899', // Desktop - pink
    '#06b6d4', // Documents - cyan
    '#f97316', // Pictures - orange
    '#14b8a6', // Movies - teal
    '#a855f7', // Music - purple
  ];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          background: 'var(--surface)',
          padding: '1rem',
          borderRadius: '8px',
          border: '1px solid var(--border)',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}>
          <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>{data.name}</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Size: {data.displaySize}
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Files: {data.fileCount.toLocaleString()}
          </p>
          <p style={{ color: 'var(--primary)', fontSize: '0.9rem', fontWeight: '600' }}>
            {data.percent}% of total
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Storage by Folder</h2>
        <div className="card-icon">
          <HardDrive size={24} color="white" />
        </div>
      </div>
      <div style={{ padding: '0.5rem 1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '6px', margin: '1rem 1rem 0', fontSize: '0.85rem' }}>
        <span style={{ color: '#10b981' }}>📌 Internal disk only</span>
        <span style={{ color: '#666', marginLeft: '0.5rem' }}>(external drives shown separately below)</span>
      </div>
      
      <div style={{ width: '100%', overflowX: 'auto', overflowY: 'hidden' }}>
        <div style={{ height: '450px', marginTop: '1rem', minWidth: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ left: 50, right: 30, top: 10, bottom: 80 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis 
              dataKey="name" 
              stroke="#888" 
              angle={-45}
              textAnchor="end"
              height={100}
              style={{ fontSize: '0.85rem' }}
            />
            <YAxis 
              stroke="#888"
              label={{ value: 'Size (GB)', angle: -90, position: 'insideLeft', fill: '#888' }}
              domain={[0, 'dataMax + 1']}
              tickFormatter={(value) => value.toFixed(1)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#667eea" minPointSize={5}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        </div>
      </div>
      
      <div style={{ 
        marginTop: '1rem',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '0.75rem'
      }}>
        {data.slice(0, 6).map((item, index) => (
          <div 
            key={item.name}
            style={{
              padding: '0.75rem',
              background: 'var(--surface)',
              borderRadius: '8px',
              borderLeft: `4px solid ${COLORS[index % COLORS.length]}`
            }}
          >
            <div style={{ 
              fontSize: '0.85rem', 
              fontWeight: '600',
              marginBottom: '0.25rem'
            }}>
              {item.name}
            </div>
            <div style={{ 
              fontSize: '1.1rem', 
              fontWeight: '700',
              color: COLORS[index % COLORS.length]
            }}>
              {item.displaySize}
            </div>
            <div style={{ 
              fontSize: '0.75rem', 
              color: 'var(--text-secondary)',
              marginTop: '0.25rem'
            }}>
              {item.fileCount.toLocaleString()} files • {item.percent}%
            </div>
          </div>
        ))}
      </div>

      <div style={{ 
        marginTop: '1rem',
        padding: '0.75rem',
        background: 'var(--surface)',
        borderRadius: '8px',
        fontSize: '0.8rem',
        color: 'var(--text-secondary)',
        textAlign: 'center'
      }}>
        📌 Internal disk only (excludes external drives and cloud storage)
      </div>
    </div>
  );
}

export default FolderBreakdownChart;
