import { useState, useEffect } from 'react';
import { storageAPI, cacheAPI } from './services/api';
import StorageOverview from './components/StorageOverview';
import CacheManager from './components/CacheManager';
import StorageChart from './components/StorageChart';
import SystemStats from './components/SystemStats';
import CategoryPieChart from './components/CategoryPieChart';
import AIRecommendationChart from './components/AIRecommendationChart';
import FolderBreakdownChart from './components/FolderBreakdownChart';
import StorageInsights from './components/StorageInsights';
import ExtendedStorageView from './components/ExtendedStorageView';
import './App.css';

function App() {
  const [storageData, setStorageData] = useState(null);
  const [storageHistory, setStorageHistory] = useState([]);
  const [systemStats, setSystemStats] = useState(null);
  const [categories, setCategories] = useState({});
  const [cacheFiles, setCacheFiles] = useState([]);
  const [allScannedFiles, setAllScannedFiles] = useState([]); // Persist all scanned files for AI
  const [folderBreakdown, setFolderBreakdown] = useState({});
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchStorageData = async () => {
    try {
      const [currentRes, historyRes, statsRes, categoriesRes, folderRes] = await Promise.all([
        storageAPI.getCurrentStorage(),
        storageAPI.getStorageHistory(50),
        storageAPI.getSystemStats(),
        cacheAPI.getCategories().catch(() => ({ data: {} })),
        storageAPI.getFolderBreakdown().catch(() => ({ data: {} }))
      ]);
      
      setStorageData(currentRes.data);
      setStorageHistory(historyRes.data);
      setSystemStats(statsRes.data);
      setCategories(categoriesRes.data);
      setFolderBreakdown(folderRes.data);
      
      // Show notification when folder scan completes
      if (folderRes.data && Object.keys(folderRes.data).length > 0) {
        const totalFolders = Object.keys(folderRes.data).length;
        const totalSize = Object.values(folderRes.data).reduce((sum, f) => sum + (f.size_bytes || 0), 0);
        const sizeMB = (totalSize / (1024 * 1024)).toFixed(1);
        
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Folder Scan Complete! 📁', {
            body: `Analyzed ${totalFolders} folders (${sizeMB} MB total)`,
            icon: '/favicon.ico'
          });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
          Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
              new Notification('Folder Scan Complete! 📁', {
                body: `Analyzed ${totalFolders} folders (${sizeMB} MB)`,
                icon: '/favicon.ico'
              });
            }
          });
        }
      }
    } catch (error) {
      console.error('Error fetching storage data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCacheUpdate = (files) => {
    setCacheFiles(files);
    // Accumulate files for AI insights (don't replace, add new ones)
    setAllScannedFiles(prev => {
      const existingPaths = new Set(prev.map(f => f.path));
      const newFiles = files.filter(f => !existingPaths.has(f.path));
      return [...prev, ...newFiles];
    });
  };

  useEffect(() => {
    fetchStorageData();
    
    if (autoRefresh) {
      const interval = setInterval(fetchStorageData, 60000); // Refresh every minute
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  return (
    <div className="app">
      <header className="header">
        <h1>Storage Monitor</h1>
        <p>Intelligent macOS storage management and cleanup</p>
      </header>

      {storageData && storageData.free_gb < 20 && (
        <div className="alert alert-danger">
          <span>⚠️</span>
          <div>
            <strong>Critical Storage Warning!</strong>
            <p>Only {storageData.free_gb.toFixed(1)}GB remaining. Clean up files immediately.</p>
          </div>
        </div>
      )}

      {storageData && storageData.free_gb < 50 && storageData.free_gb >= 20 && (
        <div className="alert alert-warning">
          <span>⚡</span>
          <div>
            <strong>Low Storage Warning</strong>
            <p>{storageData.free_gb.toFixed(1)}GB free. Consider cleaning up files.</p>
          </div>
        </div>
      )}

      <div className="dashboard">
        <StorageOverview data={storageData} onRefresh={fetchStorageData} />
        <SystemStats stats={systemStats} />
          <FolderBreakdownChart allScanned
            breakdown={folderBreakdown} 
            isLoading={!folderBreakdown || Object.keys(folderBreakdown).length === 0}
            scanStartTime={Date.now()}
          />
        <CategoryPieChart categories={categories} />
        <AIRecommendationChart files={cacheFiles} />
      </div>

      {storageHistory.length > 0 && (
        <div className="section-spacing">
          <StorageChart data={storageHistory} />
        </div>
      )}
      
      <ExtendedStorageView />

      <StorageInsights />

      <CacheManager onCleanupComplete={fetchStorageData} onCacheUpdate={handleCacheUpdate} />
    </div>
  );
}

export default App;
