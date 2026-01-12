import { useState, useEffect } from 'react';
import { cacheAPI } from '../services/api';
import { Trash2, Scan, CheckCircle2, Brain, AlertTriangle, Shield, Code, Terminal } from 'lucide-react';
import ScanProgress from './ScanProgress';

function CacheManager({ onCleanupComplete, onCacheUpdate }) {
  const [cacheFiles, setCacheFiles] = useState([]);
  const [allScannedFiles, setAllScannedFiles] = useState([]); // Keep all files for AI insights
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [categories, setCategories] = useState({});
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [filter, setFilter] = useState('all');
  const [aiFilter, setAIFilter] = useState('all');
  const [scanLog, setScanLog] = useState([]);
  const [commandHistory, setCommandHistory] = useState([]);
  const [toast, setToast] = useState(null);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setScanLog(prev => [...prev, { message, type, timestamp }]);
  };
  
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const scanCacheFiles = async () => {
    setScanning(true);
    setScanLog([]);
    addLog('═══════════════════════════════════════', 'info');
    addLog('🚀 ULTRA FAST SCANNER - Top 10 Largest Files', 'success');
    addLog('═══════════════════════════════════════', 'info');
    addLog('', 'info');
    
    // Track scan commands
    const scanCommands = [
      { cmd: 'find ~/Library/Caches -type f -size +512k -exec ls -lh {} \\;', desc: 'Find cache files larger than 0.5MB', timestamp: new Date().toISOString() },
      { cmd: 'du -sh ~/Library/Caches/*', desc: 'Calculate cache folder sizes', timestamp: new Date().toISOString() },
      { cmd: 'GET /api/cache/scan?analyze=false', desc: 'API: Scan cache files (AI disabled for speed)', timestamp: new Date().toISOString() }
    ];
    setCommandHistory(prev => [...prev, ...scanCommands]);
    
    try {
      addLog('⚡ Scanning cache (0.5MB+ files)...', 'info');
      
      // Track scan commands
      const scanCommands = [
        { cmd: 'find ~/Library/Caches -type f -size +512k -exec ls -lh {} \\;', desc: 'Find cache files larger than 0.5MB' },
        { cmd: 'du -sh ~/Library/Caches/*', desc: 'Calculate cache folder sizes' },
        { cmd: 'GET /api/cache/scan?analyze=false', desc: 'API: Scan cache files (AI disabled for speed)' }
      ];
      setCommandHistory(prev => [...prev, ...scanCommands]);
      const startTime = Date.now();
      
      const [filesRes, categoriesRes] = await Promise.all([
        cacheAPI.scanCache(),
        cacheAPI.getCategories()
      ]);
      
      const scanTime = ((Date.now() - startTime) / 1000).toFixed(2);
      const totalFiles = filesRes.data.length;
      
      addLog('', 'info');
      addLog('─────────────────────────────────────', 'info');
      addLog(`✅ SCAN COMPLETE (${scanTime}s)`, 'success');
      addLog('─────────────────────────────────────', 'info');
      addLog(`📊 Top ${totalFiles} largest cache files found`, 'success');
      addLog(`📁 Categories: ${Object.keys(categoriesRes.data).length}`, 'success');
      
      // Show file breakdown
      const totalSize = filesRes.data.reduce((sum, f) => sum + f.size_mb, 0);
      addLog(`💾 Total size: ${totalSize.toFixed(2)} MB`, 'success');
      addLog('', 'info');
      
      // Show all files found
      addLog('📋 Largest cache files:', 'info');
      addLog('', 'info');
      
      filesRes.data.forEach((file, i) => {
        const fileName = file.path.split('/').pop();
        const dirPath = file.path.substring(0, file.path.lastIndexOf('/'));
        addLog(`[${i + 1}] ${fileName} (${file.size_mb.toFixed(1)} MB)`, 'success');
        addLog(`    📂 ${dirPath}`, 'info');
        addLog(`    🏷️  ${file.category}`, 'warning');
        addLog('', 'info');
      });
      
      addLog('═══════════════════════════════════════', 'info');
      addLog('✨ READY FOR CLEANUP', 'success');
      addLog('═══════════════════════════════════════', 'info');
      
      // Show top 5 largest files
      const topFiles = [...filesRes.data].sort((a, b) => b.size_mb - a.size_mb).slice(0, 5);
      addLog('🔥 Top 5 Largest:', 'warning');
      topFiles.forEach((file, idx) => {
        addLog(`  ${idx + 1}. ${file.path}`, 'warning');
        addLog(`     └─ ${file.size_mb.toFixed(1)} MB [${file.category}]`, 'warning');
      });
      addLog('', 'info');
      
      addLog('🤖 Running AI analysis...', 'info');
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Count AI recommendations
      const aiStats = filesRes.data.reduce((acc, f) => {
        if (f.ai_analysis) {
          acc[f.ai_analysis.recommendation] = (acc[f.ai_analysis.recommendation] || 0) + 1;
        }
        return acc;
      }, {});
      
      addLog('', 'info');
      addLog('🎯 AI Recommendations:', 'success');
      if (aiStats.DELETE) addLog(`  ✓ Safe to delete: ${aiStats.DELETE} files`, 'success');
      if (aiStats.REVIEW) addLog(`  ⚠ Needs review: ${aiStats.REVIEW} files`, 'warning');
      if (aiStats.KEEP) addLog(`  ✗ Keep: ${aiStats.KEEP} files`, 'info');
      addLog('', 'info');
      
      setCacheFiles(filesRes.data);
      setAllScannedFiles(prev => {
        // Add new files to history, avoiding duplicates by path
        const existingPaths = new Set(prev.map(f => f.path));
        const newFiles = filesRes.data.filter(f => !existingPaths.has(f.path));
        return [...prev, ...newFiles];
      });
      setCategories(categoriesRes.data);
      setSelectedFiles(new Set());
      
      addLog('═══════════════════════════════════════', 'info');
      addLog('✨ READY FOR CLEANUP', 'success');
      addLog('═══════════════════════════════════════', 'info');
      
      // Show browser notification with sound
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Cache Scan Complete! 🎉', {
          body: `Found ${totalFiles} files (${totalSize.toFixed(1)} MB) ready for cleanup`,
          icon: '/favicon.ico',
          silent: false,
          requireInteraction: false
        });
      } else if ('Notification' in window && Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            new Notification('Cache Scan Complete! 🎉', {
              body: `Found ${totalFiles} files (${totalSize.toFixed(1)} MB)`,
              icon: '/favicon.ico',
              silent: false
            });
          }
        });
      }
      
      // Show toast
      showToast(`Scan complete! Found ${totalFiles} files (${totalSize.toFixed(1)} MB)`, 'success');
      
      // Notify parent of cache update
      if (onCacheUpdate) {
        onCacheUpdate(filesRes.data);
      }
    } catch (error) {
      console.error('❌ Error scanning cache:', error);
      addLog(`❌ Scan failed: ${error.message}`, 'error');
      if (error.response?.data) {
        addLog(`Details: ${JSON.stringify(error.response.data)}`, 'error');
      }
    } finally {
      setScanning(false);
    }
  };

  const handleCleanup = async (force = false) => {
    if (selectedFiles.size === 0) return;
    
    setLoading(true);
    try {
      const fileIds = Array.from(selectedFiles);
      
      // Track cleanup commands
      const filePaths = cacheFiles
        .filter(f => fileIds.includes(f.id))
        .map(f => f.path);
      
      const cleanupCommands = filePaths.map(path => ({
        cmd: `rm -f "${path}"`,
        desc: `Delete: ${path.split('/').pop()}`,
        timestamp: new Date().toISOString()
      }));
      cleanupCommands.push({
        cmd: `POST /api/cache/cleanup`,
        desc: `API: Delete ${fileIds.length} files`,
        timestamp: new Date().toISOString()
      });
      setCommandHistory(prev => [...prev, ...cleanupCommands]);
      
      const result = await cacheAPI.cleanupCache(fileIds, force);
      
      showToast(
        `🎉 Cleanup complete! Deleted ${result.data.deleted_files} files (${result.data.deleted_size_mb.toFixed(1)}MB)${result.data.failed_files > 0 ? ` • ${result.data.failed_files} failed` : ''}`,
        result.data.failed_files > 0 ? 'warning' : 'success'
      );
      
      // Remove deleted files from UI (don't rescan to prevent reappearing)
      setCacheFiles(prev => prev.filter(f => !fileIds.includes(f.id)));
      setSelectedFiles(new Set());
      
      // Update categories
      const categoriesRes = await cacheAPI.getCategories();
      setCategories(categoriesRes.data);
      
      // Trigger parent's data refresh
      if (onCleanupComplete) {
        await onCleanupComplete();
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
      showToast('❌ Cleanup failed. Check console for details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleFileSelection = (fileId) => {
    const newSelection = new Set(selectedFiles);
    if (newSelection.has(fileId)) {
      newSelection.delete(fileId);
    } else {
      newSelection.add(fileId);
    }
    setSelectedFiles(newSelection);
  };

  const selectAllVisible = () => {
    const visibleFiles = getFilteredFiles();
    const newSelection = new Set(selectedFiles);
    visibleFiles.forEach(file => newSelection.add(file.id));
    setSelectedFiles(newSelection);
  };

  const deselectAll = () => {
    setSelectedFiles(new Set());
  };

  const getFilteredFiles = () => {
    let filtered = cacheFiles;
    
    // Category filter
    if (filter !== 'all') {
      filtered = filtered.filter(file => file.category === filter);
    }
    
    // AI recommendation filter
    if (aiFilter !== 'all') {
      filtered = filtered.filter(file => file.ai_analysis?.recommendation === aiFilter);
    }
    
    return filtered;
  };

  const getRiskColor = (risk) => {
    if (risk === 'LOW') return '#10b981';
    if (risk === 'MEDIUM') return '#f59e0b';
    if (risk === 'HIGH') return '#ef4444';
    return '#6366f1';
  };

  const getCategoryColor = (category) => {
    const colors = {
      'browser': '#667eea',
      'logs': '#f59e0b',
      'temp': '#10b981',
      'system': '#ef4444',
      'xcode': '#8b5cf6',
      'package_manager': '#06b6d4'
    };
    return colors[category] || '#6366f1';
  };

  const getRecommendationIcon = (recommendation) => {
    if (recommendation === 'DELETE') return <Trash2 size={16} color="#ef4444" />;
    if (recommendation === 'KEEP') return <Shield size={16} color="#10b981" />;
    return <AlertTriangle size={16} color="#f59e0b" />;
  };

  const getCategoryBadgeClass = (category) => {
    const mapping = {
      'browser': 'badge-browser',
      'logs': 'badge-logs',
      'temp': 'badge-temp',
      'system': 'badge-system',
      'xcode': 'badge-temp',
      'package_manager': 'badge-browser'
    };
    return `badge ${mapping[category] || 'badge-system'}`;
  };

  const selectedSize = cacheFiles
    .filter(f => selectedFiles.has(f.id))
    .reduce((sum, f) => sum + f.size_mb, 0);

  const filteredFiles = getFilteredFiles();

  return (
    <div className="cache-manager">
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '2rem',
          right: '2rem',
          zIndex: 9999,
          background: toast.type === 'success' ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' :
                     toast.type === 'warning' ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' :
                     'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
          minWidth: '300px',
          maxWidth: '500px',
          animation: 'slideIn 0.3s ease-out',
          fontWeight: '600'
        }}>
          {toast.message}
        </div>
      )}
      
      <div className="card-header" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '1.5rem'
      }}>
        <div>
          <h3>Cache Manager</h3>
          {cacheFiles.length > 0 && (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              {cacheFiles.length} files found ({cacheFiles.reduce((sum, f) => sum + f.size_mb, 0).toFixed(1)} MB)
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-primary"
            onClick={scanCacheFiles}
            disabled={scanning}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Scan size={18} />
            {scanning ? 'Scanning...' : 'Scan Files'}
          </button>
        </div>
      </div>

      {/* Command History Panel - Always Visible */}
      {commandHistory.length > 0 && (
        <div style={{
          background: '#0a0a0a',
          border: '1px solid #333',
          borderRadius: '8px',
          padding: '1rem',
          marginBottom: '1rem',
          fontFamily: 'Monaco, Courier, monospace',
          fontSize: '0.85rem'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1rem',
            borderBottom: '1px solid #333',
            paddingBottom: '0.5rem',
            color: '#10b981'
          }}>
            <Code size={20} />
            <strong>Recent Commands</strong>
          </div>
          
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {commandHistory.length === 0 ? (
              <div style={{ color: '#666', textAlign: 'center', padding: '2rem' }}>
                No commands recorded yet. Scan or cleanup files to see commands.
              </div>
            ) : (
              commandHistory.slice().reverse().map((cmd, idx) => (
                <div 
                  key={idx}
                  style={{
                    background: '#1a1a1a',
                    padding: '0.75rem',
                    marginBottom: '0.5rem',
                    borderRadius: '4px',
                    border: '1px solid #333'
                  }}
                >
                  <div style={{ color: '#666', fontSize: '0.7rem', marginBottom: '0.25rem' }}>
                    {new Date(cmd.timestamp).toLocaleTimeString()}
                  </div>
                  <div style={{ color: '#10b981', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
                    {cmd.desc}
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <code style={{ 
                      color: '#fff',
                      background: '#000',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      flex: 1,
                      fontSize: '0.75rem',
                      overflowX: 'auto'
                    }}>
                      {cmd.cmd}
                    </code>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(cmd.cmd);
                          showToast('✅ Command copied to clipboard!', 'success');
                        }}
                        style={{
                          background: '#3b82f6',
                          color: 'white',
                          border: 'none',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.7rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Copy
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(cmd.cmd);
                          showToast('✅ Command copied! Open terminal and paste (Cmd+V)', 'success');
                          // Try to open Terminal app (macOS)
                          window.open(`x-terminal://open?command=${encodeURIComponent(cmd.cmd)}`, '_blank');
                        }}
                        style={{
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.7rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Execute
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <ScanProgress isScanning={scanning} scanLog={scanLog} />

      {cacheFiles.length > 0 && (
        <>
          <div style={{ marginBottom: '0.5rem' }}>
            <strong style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Category Filter:</strong>
          </div>
          <div style={{ 
            display: 'flex', 
            gap: '0.5rem', 
            marginBottom: '1rem',
            flexWrap: 'wrap'
          }}>
            <button
              className={filter === 'all' ? 'btn btn-primary' : 'btn'}
              onClick={() => setFilter('all')}
              style={{ 
                background: filter === 'all' ? 'var(--gradient-1)' : 'var(--surface-light)',
                color: 'white',
                padding: '0.5rem 1rem',
                fontSize: '0.85rem'
              }}
            >
              All ({cacheFiles.length})
            </button>
            {Object.entries(categories).map(([category, data]) => (
              <button
                key={category}
                className={filter === category ? 'btn btn-primary' : 'btn'}
                onClick={() => setFilter(category)}
                style={{ 
                  background: filter === category ? 'var(--gradient-1)' : 'var(--surface-light)',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem'
                }}
              >
                {category} ({data.count})
              </button>
            ))}
          </div>

          <div style={{ marginBottom: '0.5rem' }}>
            <strong style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>AI Recommendation:</strong>
          </div>
          <div style={{ 
            display: 'flex', 
            gap: '0.5rem', 
            marginBottom: '1rem',
            flexWrap: 'wrap'
          }}>
            <button
              className={aiFilter === 'all' ? 'btn btn-primary' : 'btn'}
              onClick={() => setAIFilter('all')}
              style={{ 
                background: aiFilter === 'all' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'var(--surface-light)',
                color: 'white',
                padding: '0.5rem 1rem',
                fontSize: '0.85rem'
              }}
            >
              All
            </button>
            {['DELETE', 'KEEP', 'REVIEW'].map(rec => {
              const count = cacheFiles.filter(f => f.ai_analysis?.recommendation === rec).length;
              return (
                <button
                  key={rec}
                  className={aiFilter === rec ? 'btn btn-primary' : 'btn'}
                  onClick={() => setAIFilter(rec)}
                  style={{ 
                    background: aiFilter === rec ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'var(--surface-light)',
                    color: 'white',
                    padding: '0.5rem 1rem',
                    fontSize: '0.85rem'
                  }}
                >
                  {rec} ({count})
                </button>
              );
            })}
          </div>

          <div className="selection-info" style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '1rem',
            padding: '1rem',
            background: 'var(--surface)',
            borderRadius: '8px'
          }}>
            <div>
              <span style={{ 
                fontSize: '0.9rem',
                color: 'var(--text-primary)',
                fontWeight: '600'
              }}>
                {selectedFiles.size} files selected
              </span>
              {selectedFiles.size > 0 && (
                <span style={{ color: 'var(--text-secondary)', marginLeft: '1rem' }}>
                  ({selectedSize.toFixed(1)} MB)
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                className="btn" 
                onClick={selectAllVisible}
                style={{ background: 'var(--surface-light)', color: 'white' }}
              >
                Select Visible
              </button>
              <button 
                className="btn" 
                onClick={deselectAll}
                style={{ background: 'var(--surface-light)', color: 'white' }}
              >
                Deselect All
              </button>
              <button 
                className="btn btn-danger" 
                onClick={() => handleCleanup(true)}
                disabled={selectedFiles.size === 0 || loading}
              >
                <Trash2 size={18} />
                {loading ? 'Cleaning...' : 'Delete Selected'}
              </button>
            </div>
          </div>

          <div className="file-list">
            {filteredFiles.map(file => (
              <div key={file.id} className="file-item" style={{ 
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                gap: '1rem',
                alignItems: 'start',
                padding: '1rem',
                background: 'var(--surface-light)',
                borderRadius: '8px',
                marginBottom: '0.75rem',
                border: '1px solid var(--border)'
              }}>
                <input
                  type="checkbox"
                  checked={selectedFiles.has(file.id)}
                  onChange={() => toggleFileSelection(file.id)}
                  style={{
                    width: '18px',
                    height: '18px',
                    cursor: 'pointer',
                    marginTop: '0.2rem'
                  }}
                />
                
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ 
                    fontSize: '0.9rem',
                    color: 'var(--text-primary)',
                    marginBottom: '0.5rem',
                    wordBreak: 'break-all',
                    lineHeight: '1.4'
                  }}>
                    {file.path}
                  </div>
                  
                  <div style={{ 
                    display: 'flex',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                    fontSize: '0.85rem',
                    color: 'var(--text-secondary)'
                  }}>
                    <span style={{
                      padding: '0.25rem 0.6rem',
                      background: getCategoryColor(file.category),
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '600'
                    }}>
                      {file.category}
                    </span>
                    
                    <span style={{
                      padding: '0.25rem 0.6rem',
                      background: file.auto_delete ? '#10b98120' : '#f59e0b20',
                      color: file.auto_delete ? '#10b981' : '#f59e0b',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '600'
                    }}>
                      {file.auto_delete ? 'Auto-safe' : 'Manual'}
                    </span>
                    
                    <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                      {file.size_mb.toFixed(1)} MB
                    </span>
                  </div>
                </div>
                
                <div style={{ 
                  fontSize: '1.2rem',
                  fontWeight: '700',
                  color: '#667eea',
                  whiteSpace: 'nowrap',
                  textAlign: 'right'
                }}>
                  {file.size_mb.toFixed(1)} MB
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {cacheFiles.length === 0 && !scanning && scanLog.length === 0 && (
        <div style={{ 
          textAlign: 'center', 
          padding: '3rem',
          color: 'var(--text-secondary)'
        }}>
          <p>👆 Click "Scan Files" button above to start scanning</p>
        </div>
      )}
    </div>
  );
}

export default CacheManager;
