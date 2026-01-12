import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Package } from 'lucide-react';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];

function CategoryPieChart({ categories }) {
  if (!categories || Object.keys(categories).length === 0) {
    return null;
  }

  const data = Object.entries(categories).map(([name, info]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value: info.size_mb,
    count: info.count
  }));

  const totalSize = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="card" style={{ gridColumn: 'span 1' }}>
      <div className="card-header">
        <h2 className="card-title">Storage by Category</h2>
        <div className="card-icon">
          <Package size={24} color="white" />
        </div>
      </div>
      
      <div className="chart-container" style={{ height: '300px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value, name, props) => [
                `${value.toFixed(1)} MB (${props.payload.count} files)`,
                props.payload.name
              ]}
              contentStyle={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                color: 'var(--text-primary)'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      
      <div style={{ marginTop: '1rem' }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Total: {totalSize.toFixed(1)} MB across {data.reduce((sum, d) => sum + d.count, 0)} files
        </div>
      </div>
    </div>
  );
}

export default CategoryPieChart;
