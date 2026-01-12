import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Brain } from 'lucide-react';

function AIRecommendationChart({ files }) {
  if (!files || files.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">AI Insights</h2>
          <div className="card-icon">
            <Brain size={24} color="white" />
          </div>
        </div>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Brain size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
          <p>No AI analysis available yet.</p>
          <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Scan files to see AI recommendations.</p>
        </div>
      </div>
    );
  }

  // Aggregate by recommendation
  const recommendations = files.reduce((acc, file) => {
    const rec = file.ai_recommendation || 'REVIEW';
    if (!acc[rec]) {
      acc[rec] = { count: 0, size: 0 };
    }
    acc[rec].count += 1;
    acc[rec].size += file.size_mb;
    return acc;
  }, {});

  const data = Object.entries(recommendations).map(([name, info]) => ({
    name,
    'File Count': info.count,
    'Size (MB)': Math.round(info.size)
  }));

  const getColor = (name) => {
    if (name === 'DELETE') return '#ef4444';
    if (name === 'KEEP') return '#10b981';
    return '#f59e0b';
  };

  return (
    <div className="card" style={{ gridColumn: 'span 1' }}>
      <div className="card-header">
        <h2 className="card-title">AI Recommendations</h2>
        <div className="card-icon" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
          <Brain size={24} color="white" />
        </div>
      </div>
      
      <div style={{ width: '100%', overflowX: 'auto', overflowY: 'hidden' }}>
        <div className="chart-container" style={{ height: '300px', minWidth: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis 
              dataKey="name" 
              stroke="var(--text-secondary)"
              style={{ fontSize: '0.75rem' }}
            />
            <YAxis 
              stroke="var(--text-secondary)"
              style={{ fontSize: '0.75rem' }}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                color: 'var(--text-primary)'
              }}
            />
            <Legend />
            <Bar dataKey="File Count" fill="#6366f1" />
            <Bar dataKey="Size (MB)" fill="#8b5cf6" />
          </BarChart>
        </ResponsiveContainer>
        </div>
      </div>
      
      <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        {data.map(item => (
          <div key={item.name} style={{ 
            padding: '0.5rem 1rem',
            background: 'var(--surface-light)',
            borderRadius: '8px',
            fontSize: '0.85rem'
          }}>
            <span style={{ 
              color: item.name === 'DELETE' ? '#ef4444' : 
                     item.name === 'KEEP' ? '#10b981' : '#f59e0b',
              fontWeight: '600'
            }}>
              {item.name}
            </span>
            {': '}
            {item['File Count']} files ({item['Size (MB)']} MB)
          </div>
        ))}
      </div>
    </div>
  );
}

export default AIRecommendationChart;
