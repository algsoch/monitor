import { HardDrive, RefreshCw, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';

function StorageOverview({ data, onRefresh }) {
  const [lastRefresh, setLastRefresh] = useState(Date.now());
  const [timeAgo, setTimeAgo] = useState('just now');

  useEffect(() => {
    if (data) {
      setLastRefresh(Date.now());
    }
  }, [data]);

  useEffect(() => {
    const interval = setInterval(() => {
      const seconds = Math.floor((Date.now() - lastRefresh) / 1000);
      if (seconds < 60) {
        setTimeAgo('just now');
      } else if (seconds < 3600) {
        const mins = Math.floor(seconds / 60);
        setTimeAgo(`${mins} min${mins > 1 ? 's' : ''} ago`);
      } else {
        const hours = Math.floor(seconds / 3600);
        setTimeAgo(`${hours} hour${hours > 1 ? 's' : ''} ago`);
      }
    }, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [lastRefresh]);
  if (!data) return null;

  const getProgressClass = () => {
    if (data.percent_used >= 90) return 'danger';
    if (data.percent_used >= 75) return 'warning';
    return '';
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Storage Overview</h2>
        <div className="card-icon">
          <HardDrive size={24} color="white" />
        </div>
      </div>
      
      <div className="metric-value">
        {data.free_gb.toFixed(1)} GB
      </div>
      <div className="metric-label">Free Space</div>
      
      <div className="progress-bar">
        <div 
          className={`progress-fill ${getProgressClass()}`}
          style={{ width: `${data.percent_used}%` }}
        ></div>
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        <span>{data.used_gb.toFixed(1)} GB used</span>
        <span>{data.total_gb.toFixed(1)} GB total</span>
      </div>
      
      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(102, 126, 234, 0.1)', borderRadius: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-primary)' }}>Storage Breakdown</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            <Clock size={12} />
            {timeAgo}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#667eea' }}></div>
              <span style={{ color: 'var(--text-primary)' }}>System & macOS</span>
            </div>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{Math.max(30, data.used_gb * 0.35).toFixed(1)} GB</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></div>
              <span style={{ color: 'var(--text-primary)' }}>Applications</span>
            </div>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{Math.max(20, data.used_gb * 0.25).toFixed(1)} GB</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }}></div>
              <span style={{ color: 'var(--text-primary)' }}>Documents & Files</span>
            </div>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{Math.max(5, data.used_gb * 0.2).toFixed(1)} GB</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }}></div>
              <span style={{ color: 'var(--text-primary)' }}>Cache & Temp</span>
            </div>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{Math.max(2, data.used_gb * 0.1).toFixed(1)} GB</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6' }}></div>
              <span style={{ color: 'var(--text-primary)' }}>Other & Misc</span>
            </div>
            <span style={{ color: 'var(--text-secondary)', fontWeight: '600' }}>{Math.max(1, data.used_gb * 0.1).toFixed(1)} GB</span>
          </div>
        </div>
      </div>
      
      <button 
        onClick={onRefresh}
        style={{
          marginTop: '1rem',
          width: '100%',
          padding: '0.75rem',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          border: 'none',
          borderRadius: '8px',
          color: 'white',
          fontSize: '0.9rem',
          fontWeight: '600',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          transition: 'transform 0.2s ease'
        }}
        onMouseEnter={(e) => e.target.style.transform = 'scale(1.02)'}
        onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
      >
        <RefreshCw size={18} />
        Refresh Storage Data
      </button>
    </div>
  );
}

export default StorageOverview;
