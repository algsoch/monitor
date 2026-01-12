import { Cpu, Activity, MemoryStick, HardDrive } from 'lucide-react';

function SystemStats({ stats }) {
  if (!stats) return null;

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">System Performance & Memory</h2>
        <div className="card-icon">
          <Activity size={24} color="white" />
        </div>
      </div>
      
      <div style={{ marginTop: '1rem' }}>
        {/* CPU Usage */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Cpu size={16} color="var(--primary)" />
              <span className="metric-label">CPU Usage</span>
            </div>
            <span style={{ fontWeight: '600', color: 'var(--primary)' }}>
              {stats.cpu_percent}%
            </span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ width: `${stats.cpu_percent}%` }}
            ></div>
          </div>
        </div>
        
        {/* RAM Usage */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MemoryStick size={16} color="var(--secondary)" />
              <span className="metric-label">RAM Usage</span>
            </div>
            <span style={{ fontWeight: '600', color: 'var(--secondary)' }}>
              {stats.memory_percent}%
            </span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ 
                width: `${stats.memory_percent}%`,
                background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
              }}
            ></div>
          </div>
          {stats.memory && (
            <div style={{ 
              marginTop: '0.5rem',
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              justifyContent: 'space-between'
            }}>
              <span>{stats.memory.used_value} {stats.memory.used_unit} used</span>
              <span>{stats.memory.available_value} {stats.memory.available_unit} available</span>
            </div>
          )}
        </div>
        
        {/* Disk I/O */}
        <div style={{ 
          padding: '1rem',
          background: 'var(--surface)',
          borderRadius: '8px',
          marginTop: '1rem'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            marginBottom: '0.75rem'
          }}>
            <HardDrive size={16} color="var(--accent)" />
            <span className="metric-label">Disk I/O (Since Boot)</span>
          </div>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: '1rem'
          }}>
            <div>
              <div style={{ 
                fontSize: '0.75rem', 
                color: 'var(--text-secondary)',
                marginBottom: '0.25rem'
              }}>Read</div>
              <div style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--success)' }}>
                {stats.disk_io.read_value} {stats.disk_io.read_unit}
              </div>
            </div>
            <div>
              <div style={{ 
                fontSize: '0.75rem', 
                color: 'var(--text-secondary)',
                marginBottom: '0.25rem'
              }}>Write</div>
              <div style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--warning)' }}>
                {stats.disk_io.write_value} {stats.disk_io.write_unit}
              </div>
            </div>
          </div>
          <div style={{ 
            marginTop: '0.5rem',
            fontSize: '0.7rem',
            color: 'var(--text-secondary)',
            fontStyle: 'italic',
            textAlign: 'center'
          }}>
            Total data transferred since system boot
          </div>
        </div>
      </div>
    </div>
  );
}

export default SystemStats;
