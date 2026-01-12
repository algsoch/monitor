import { useState, useEffect } from 'react';
import { HardDrive, Cloud, FileText } from 'lucide-react';
import { storageAPI } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Cell } from 'recharts';

function ExtendedStorageView() {
  const [externalDrives, setExternalDrives] = useState({});
  const [cloudStorage, setCloudStorage] = useState({});
  const [fileTypes, setFileTypes] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [drivesRes, cloudRes, typesRes] = await Promise.all([
        storageAPI.getExternalDrives().catch(() => ({ data: {} })),
        storageAPI.getCloudStorage().catch(() => ({ data: {} })),
        storageAPI.getFileTypes().catch(() => ({ data: {} }))
      ]);
      
      setExternalDrives(drivesRes.data);
      setCloudStorage(cloudRes.data);
      setFileTypes(typesRes.data);
    } catch (error) {
      console.error('Error loading extended storage:', error);
    } finally {
      setLoading(false);
    }
  };

  const fileTypeChartData = Object.entries(fileTypes)
    .slice(0, 15)
    .map(([ext, data]) => ({
      extension: ext.toUpperCase(),
      count: data.count,
      size_gb: data.size_gb,
      size_mb: data.size_mb
    }));

  const COLORS = ['#667eea', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#a855f7'];

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading extended storage data...</div>;
  }

  return (
    <>
      {/* External Drives */}
      {Object.keys(externalDrives).length > 0 && (
        <div className="card section-spacing" style={{ gridColumn: '1 / -1', marginBottom: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">External Drives</h2>
            <div className="card-icon">
              <HardDrive size={24} color="white" />
            </div>
          </div>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1rem',
            marginTop: '1rem'
          }}>
            {Object.entries(externalDrives).map(([path, drive]) => (
              <div 
                key={path}
                style={{
                  background: 'var(--surface-light)',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ 
                  fontSize: '1.1rem', 
                  fontWeight: '700',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <HardDrive size={20} color="#667eea" />
                  {drive.name}
                </div>
                
                <div style={{ 
                  background: 'var(--background)',
                  borderRadius: '8px',
                  height: '8px',
                  overflow: 'hidden',
                  marginBottom: '1rem'
                }}>
                  <div style={{
                    background: drive.percent > 80 ? '#ef4444' : drive.percent > 60 ? '#f59e0b' : '#10b981',
                    height: '100%',
                    width: `${drive.percent}%`,
                    transition: 'width 0.3s ease'
                  }} />
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', fontSize: '0.85rem' }}>
                  <div>
                    <div style={{ color: 'var(--text-secondary)' }}>Used</div>
                    <div style={{ fontWeight: '600', fontSize: '1rem', color: '#667eea' }}>
                      {drive.used_gb} GB
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-secondary)' }}>Free</div>
                    <div style={{ fontWeight: '600', fontSize: '1rem', color: '#10b981' }}>
                      {drive.free_gb} GB
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-secondary)' }}>Total</div>
                    <div style={{ fontWeight: '600', fontSize: '1rem' }}>
                      {drive.size_gb} GB
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-secondary)' }}>Type</div>
                    <div style={{ fontWeight: '600', fontSize: '1rem' }}>
                      {drive.fstype}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cloud Storage */}
      {Object.keys(cloudStorage).length > 0 && (
        <div className="card section-spacing" style={{ gridColumn: '1 / -1', marginBottom: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">Cloud Storage</h2>
            <div className="card-icon" style={{ background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)' }}>
              <Cloud size={24} color="white" />
            </div>
          </div>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem',
            marginTop: '1rem'
          }}>
            {Object.entries(cloudStorage).map(([name, data]) => (
              <div 
                key={name}
                style={{
                  background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(8, 145, 178, 0.1) 100%)',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  border: '1px solid rgba(6, 182, 212, 0.3)'
                }}
              >
                <div style={{ 
                  fontSize: '1.1rem', 
                  fontWeight: '700',
                  marginBottom: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <Cloud size={20} color="#06b6d4" />
                  {name}
                </div>
                
                <div style={{ fontSize: '2rem', fontWeight: '700', color: '#06b6d4', marginBottom: '0.5rem' }}>
                  {data.size_gb} GB
                </div>
                
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {data.path}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* File Types */}
      {Object.keys(fileTypes).length > 0 && (
        <div className="card section-spacing" style={{ gridColumn: '1 / -1', marginBottom: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">Storage by File Type</h2>
            <div className="card-icon" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)' }}>
              <FileText size={24} color="white" />
            </div>
          </div>
          
          <div style={{ width: '100%', overflowX: 'auto', overflowY: 'hidden' }}>
            <div style={{ height: '400px', marginTop: '1rem', minWidth: '600px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fileTypeChartData} margin={{ left: 50, right: 30, top: 10, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis 
                    dataKey="extension" 
                    stroke="#888" 
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    style={{ fontSize: '0.85rem' }}
                  />
                  <YAxis 
                    stroke="#888"
                    label={{ value: 'Size (GB)', angle: -90, position: 'insideLeft', fill: '#888' }}
                    tickFormatter={(value) => value.toFixed(1)}
                  />
                  <Tooltip 
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                    formatter={(value, name) => {
                      if (name === 'size_gb') return [`${value} GB`, 'Size'];
                      if (name === 'count') return [`${value.toLocaleString()}`, 'Files'];
                      return value;
                    }}
                  />
                  <Bar dataKey="size_gb" radius={[8, 8, 0, 0]} minPointSize={5}>
                    {fileTypeChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div style={{ 
            marginTop: '2rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: '0.75rem'
          }}>
            {Object.entries(fileTypes).slice(0, 12).map(([ext, data], index) => (
              <div 
                key={ext}
                style={{
                  padding: '0.75rem',
                  background: 'var(--surface-light)',
                  borderRadius: '8px',
                  borderLeft: `4px solid ${COLORS[index % COLORS.length]}`
                }}
              >
                <div style={{ fontSize: '0.9rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                  .{ext.toUpperCase()}
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: '700', color: COLORS[index % COLORS.length] }}>
                  {data.size_gb >= 1 ? `${data.size_gb} GB` : `${data.size_mb} MB`}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {data.count.toLocaleString()} files
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default ExtendedStorageView;
