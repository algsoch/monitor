import { useState, useEffect } from 'react';
import { Brain, AlertTriangle, TrendingDown, TrendingUp, Info } from 'lucide-react';
import { storageAPI } from '../services/api';

function StorageInsights() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timePeriod, setTimePeriod] = useState('7days');

  useEffect(() => {
    loadInsights();
  }, [timePeriod]);

  const loadInsights = async () => {
    try {
      const hours = timePeriod === '7days' ? 24 * 7 : 24 * 30;
      const response = await storageAPI.getInsights(hours);
      setInsights(response.data);
    } catch (error) {
      console.error('Error loading insights:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <h2 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Brain size={24} /> AI Storage Insights
        </h2>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Analyzing storage patterns...
        </div>
      </div>
    );
  }

  if (!insights) {
    return null;
  }

  const { anomalies, pattern, recommendations } = insights;

  return (
    <div className="card section-spacing" style={{ gridColumn: '1 / -1', marginTop: '2rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <Brain size={24} /> AI Storage Insights
        </h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setTimePeriod('7days')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: '600',
              background: timePeriod === '7days' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'var(--surface-light)',
              color: 'white',
              transition: 'all 0.3s ease'
            }}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => setTimePeriod('30days')}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: '600',
              background: timePeriod === '30days' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'var(--surface-light)',
              color: 'white',
              transition: 'all 0.3s ease'
            }}
          >
            Last 30 Days
          </button>
        </div>
      </div>

      {/* Anomalies */}
      {anomalies && anomalies.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ 
            fontSize: '1rem', 
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#f59e0b'
          }}>
            <AlertTriangle size={20} />
            Detected Storage Changes (Last 24h)
          </h3>
          
          {anomalies.map((anomaly, idx) => (
            <div 
              key={idx}
              style={{
                background: anomaly.type === 'decrease' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                border: `1px solid ${anomaly.type === 'decrease' ? '#10b981' : '#ef4444'}`,
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.5rem',
                    marginBottom: '0.5rem'
                  }}>
                    {anomaly.type === 'decrease' ? (
                      <TrendingDown size={20} color="#10b981" />
                    ) : (
                      <TrendingUp size={20} color="#ef4444" />
                    )}
                    <strong style={{ fontSize: '1.1rem' }}>
                      {anomaly.change_gb > 0 ? '+' : ''}{anomaly.change_gb} GB
                    </strong>
                    <span style={{ 
                      color: 'var(--text-secondary)', 
                      fontSize: '0.85rem' 
                    }}>
                      ({anomaly.from_gb} GB → {anomaly.to_gb} GB)
                    </span>
                  </div>
                  
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    📅 {new Date(anomaly.timestamp).toLocaleString()}
                    <span style={{ marginLeft: '1rem' }}>
                      ⏱️ Changed in {anomaly.time_minutes} minutes
                    </span>
                  </div>
                </div>
                
                <span style={{
                  padding: '0.25rem 0.75rem',
                  background: anomaly.severity === 'high' ? '#ef4444' : '#f59e0b',
                  color: 'white',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: '600'
                }}>
                  {anomaly.severity.toUpperCase()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pattern Analysis */}
      {pattern && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ 
            fontSize: '1rem', 
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Info size={20} />
            Usage Pattern (Last {timePeriod === '7days' ? '7' : '30'} days)
          </h3>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem'
          }}>
            <div style={{ background: 'var(--surface-light)', padding: '1rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Average</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#3b82f6' }}>
                {pattern.average_gb} GB
              </div>
            </div>
            
            <div style={{ background: 'var(--surface-light)', padding: '1rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Range</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#8b5cf6' }}>
                {pattern.min_gb} - {pattern.max_gb} GB
              </div>
            </div>
            
            <div style={{ background: 'var(--surface-light)', padding: '1rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Variance</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#f59e0b' }}>
                {pattern.variance_gb} GB
              </div>
            </div>
            
            <div style={{ background: 'var(--surface-light)', padding: '1rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Trend</div>
              <div style={{ 
                fontSize: '1.2rem', 
                fontWeight: '700',
                color: pattern.trend === 'increasing' ? '#ef4444' : 
                       pattern.trend === 'decreasing' ? '#10b981' : '#6b7280',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}>
                {pattern.trend === 'increasing' && <TrendingUp size={20} />}
                {pattern.trend === 'decreasing' && <TrendingDown size={20} />}
                {pattern.trend}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations && recommendations.length > 0 && (
        <div>
          <h3 style={{ 
            fontSize: '1rem', 
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Brain size={20} />
            AI Recommendations
          </h3>
          
          {recommendations.map((rec, idx) => (
            <div 
              key={idx}
              style={{
                background: 'var(--surface-light)',
                borderLeft: '4px solid #667eea',
                borderRadius: '4px',
                padding: '1rem',
                marginBottom: '1rem'
              }}
            >
              <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>
                {rec.message}
              </div>
              
              {rec.action && (
                <div style={{ 
                  fontSize: '0.85rem', 
                  color: 'var(--text-secondary)',
                  marginTop: '0.5rem'
                }}>
                  💡 {rec.action}
                </div>
              )}
              
              {rec.possible_causes && (
                <div style={{ marginTop: '0.75rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                    Possible Causes:
                  </div>
                  {rec.possible_causes.map((cause, cidx) => (
                    <div 
                      key={cidx}
                      style={{
                        background: '#0a0a0a',
                        padding: '0.75rem',
                        borderRadius: '4px',
                        marginBottom: '0.5rem',
                        fontSize: '0.85rem'
                      }}
                    >
                      <div style={{ color: '#10b981', marginBottom: '0.25rem' }}>
                        {cause.cause} ({cause.likelihood} likelihood)
                      </div>
                      <div style={{ color: '#666', fontSize: '0.8rem' }}>
                        Examples: {cause.examples.join(', ')}
                      </div>
                      {cause.command && (
                        <div style={{ 
                          marginTop: '0.5rem',
                          padding: '0.5rem',
                          background: '#000',
                          borderRadius: '4px',
                          fontFamily: 'Monaco, Courier, monospace',
                          fontSize: '0.75rem',
                          color: '#fff'
                        }}>
                          $ {cause.command}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {anomalies.length === 0 && recommendations.length === 0 && (
        <div style={{ 
          padding: '2rem', 
          textAlign: 'center',
          color: 'var(--text-secondary)'
        }}>
          ✅ No unusual storage activity detected in the last {timePeriod === '7days' ? '7 days' : '30 days'}
        </div>
      )}
    </div>
  );
}

export default StorageInsights;
