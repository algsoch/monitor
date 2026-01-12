import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useState } from 'react';

function StorageChart({ data }) {
  const [timePeriod, setTimePeriod] = useState('today');
  
  const filterDataByPeriod = () => {
    const now = new Date();
    return data.filter(item => {
      const itemDate = new Date(item.timestamp);
      switch(timePeriod) {
        case 'today':
          return itemDate.toDateString() === now.toDateString();
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return itemDate >= weekAgo;
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          return itemDate >= monthAgo;
        case '6months':
          const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
          return itemDate >= sixMonthsAgo;
        case 'year':
          const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          return itemDate >= yearAgo;
        default:
          return true;
      }
    });
  };
  
  const filteredData = filterDataByPeriod();
  const chartData = filteredData.map(item => ({
    time: timePeriod === 'today' ? new Date(item.timestamp).toLocaleTimeString() : new Date(item.timestamp).toLocaleDateString(),
    free: item.free_gb,
    used: item.used_gb
  })).reverse();

  // Calculate dynamic Y-axis domain
  const allValues = chartData.flatMap(d => [d.free, d.used]);
  const minValue = Math.floor(Math.min(...allValues) * 0.95);
  const maxValue = Math.ceil(Math.max(...allValues) * 1.05);
  
  // Check if data is constant (no variation)
  const isConstant = allValues.length > 0 && Math.max(...allValues) - Math.min(...allValues) < 0.1;
  
  // For near-constant data, show tighter range for better visibility
  const yAxisDomain = isConstant 
    ? [Math.floor(Math.min(...allValues)) - 5, Math.ceil(Math.max(...allValues)) + 5]
    : [minValue, maxValue];

  return (
    <div className="card" style={{ gridColumn: '1 / -1', marginBottom: '2rem' }}>
      <div className="card-header">
        <h2 className="card-title">Storage Trend</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['today', 'week', 'month', '6months', 'year'].map(period => (
            <button
              key={period}
              onClick={() => setTimePeriod(period)}
              style={{
                padding: '0.4rem 0.8rem',
                background: timePeriod === period ? '#667eea' : 'transparent',
                border: '1px solid #667eea',
                borderRadius: '6px',
                color: timePeriod === period ? 'white' : '#667eea',
                cursor: 'pointer',
                fontSize: '0.85rem',
                textTransform: 'capitalize'
              }}
            >
              {period === '6months' ? '6 months' : period}
            </button>
          ))}
        </div>
        <div className="card-icon">
          <TrendingUp size={24} color="white" />
        </div>
      </div>
      
      {isConstant && (
        <div style={{ 
          marginTop: '1rem', 
          padding: '0.75rem 1rem', 
          background: 'rgba(102, 126, 234, 0.1)', 
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          ℹ️ <span>Storage is stable - no significant changes in {
            timePeriod === 'today' ? 'the last 24 hours' : 
            timePeriod === '6months' ? 'the last 6 months' : 
            `the last ${timePeriod}`
          }</span>
        </div>
      )}
      
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis 
              dataKey="time" 
              stroke="var(--text-secondary)"
              style={{ fontSize: '0.75rem' }}
            />
            <YAxis 
              stroke="var(--text-secondary)"
              style={{ fontSize: '0.75rem' }}
              domain={yAxisDomain}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                color: 'var(--text-primary)'
              }}
            />
            <Line 
              type="monotone" 
              dataKey="free" 
              stroke="#6366f1" 
              strokeWidth={3}
              dot={false}
              name="Free Space (GB)"
            />
            <Line 
              type="monotone" 
              dataKey="used" 
              stroke="#8b5cf6" 
              strokeWidth={3}
              dot={false}
              name="Used Space (GB)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default StorageChart;
