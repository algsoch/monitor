import { useState, useEffect } from 'react';
import { Terminal, Loader, Activity } from 'lucide-react';

function ScanProgress({ isScanning, scanLog }) {
  if (!isScanning && scanLog.length === 0) return null;

  return (
    <div className="card" style={{ 
      marginTop: '1rem',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%)',
      color: '#00ff00',
      fontFamily: 'Monaco, "Courier New", monospace',
      fontSize: '0.8rem',
      boxShadow: '0 0 20px rgba(0, 255, 0, 0.1)',
      border: '1px solid #00ff0033'
    }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '0.5rem',
        marginBottom: '1rem',
        padding: '0.75rem',
        background: 'rgba(0, 255, 0, 0.05)',
        borderRadius: '6px',
        borderLeft: '3px solid #00ff00'
      }}>
        {isScanning ? (
          <Activity size={18} className="spin" style={{ color: '#00ff00' }} />
        ) : (
          <Terminal size={18} style={{ color: '#00ff00' }} />
        )}
        <span style={{ fontWeight: '700', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
          {isScanning ? '⚡ Scanning in progress...' : '✓ Scan complete'}
        </span>
      </div>
      
      <div style={{ 
        maxHeight: '500px', 
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: '1rem',
        background: '#000000',
        borderRadius: '8px',
        border: '1px solid #00ff0022',
        lineHeight: '1.6'
      }}>
        {scanLog.map((log, index) => (
          <div 
            key={index} 
            style={{ 
              marginBottom: '0.25rem',
              color: log.type === 'error' ? '#ff3333' : 
                     log.type === 'success' ? '#00ff00' :
                     log.type === 'warning' ? '#ffaa00' : '#00dd00',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {log.timestamp && <span style={{ color: '#666', marginRight: '0.5rem' }}>[{log.timestamp}]</span>}
            {log.message}
          </div>
        ))}
        {isScanning && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            color: '#00ff00',
            marginTop: '1rem',
            fontSize: '0.9rem'
          }}>
            <span className="blink" style={{ fontSize: '1.2rem' }}>▋</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default ScanProgress;
