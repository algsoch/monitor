from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List
from app.database import get_db
from app.models.database import StorageSnapshot, CacheFile, DeletionLog
from app.models.schemas import StorageInfo, CacheFileInfo
from app.services.storage_service import StorageMonitorService
from app.services.notification_service import NotificationService
from app.services.analytics_service import StorageAnalytics
from app.services.storage_analyzer import StorageAnalyzer
from datetime import datetime

router = APIRouter(prefix="/api/storage", tags=["storage"])

storage_service = StorageMonitorService()
notification_service = NotificationService()
analytics_service = StorageAnalytics()

# Global progress tracker for folder scanning
folder_scan_progress = {
    "scanning": False,
    "current_folder": "",
    "folders_scanned": 0,
    "total_folders": 0
}

@router.get("/folder-progress")
async def get_folder_scan_progress():
    """Get current folder scan progress"""
    return folder_scan_progress

@router.get("/current", response_model=StorageInfo)
async def get_current_storage(db: AsyncSession = Depends(get_db)):
    """Get current storage information"""
    storage_info = storage_service.get_storage_info()
    
    # Save snapshot
    snapshot = StorageSnapshot(
        total_gb=storage_info.total_gb,
        used_gb=storage_info.used_gb,
        free_gb=storage_info.free_gb,
        percent_used=storage_info.percent_used,
        timestamp=storage_info.timestamp
    )
    db.add(snapshot)
    await db.commit()
    
    # Check for alerts
    alert = storage_service.should_alert(storage_info.free_gb)
    if alert:
        notification_service.send_storage_alert(alert['type'], storage_info.free_gb)
    
    return storage_info

@router.get("/history", response_model=List[StorageInfo])
async def get_storage_history(limit: int = 100, db: AsyncSession = Depends(get_db)):
    """Get storage history"""
    result = await db.execute(
        select(StorageSnapshot)
        .order_by(desc(StorageSnapshot.timestamp))
        .limit(limit)
    )
    snapshots = result.scalars().all()
    
    return [
        StorageInfo(
            total_gb=s.total_gb,
            used_gb=s.used_gb,
            free_gb=s.free_gb,
            percent_used=s.percent_used,
            timestamp=s.timestamp
        )
        for s in snapshots
    ]

@router.get("/stats")
async def get_system_stats():
    """Get system statistics"""
    return storage_service.get_system_stats()

@router.get("/folder-breakdown")
async def get_folder_breakdown():
    """Get storage breakdown by folders (internal disk only)"""
    return storage_service.get_folder_breakdown()

@router.get("/analytics")
async def get_storage_analytics(db: AsyncSession = Depends(get_db)):
    """Get ML-powered storage analytics, trends, and predictions"""
    # Get history
    result = await db.execute(
        select(StorageSnapshot)
        .order_by(desc(StorageSnapshot.timestamp))
        .limit(500)
    )
    snapshots = result.scalars().all()
    
    history_data = [
        {
            'timestamp': s.timestamp.isoformat(),
            'used_gb': s.used_gb,
            'free_gb': s.free_gb
        }
        for s in reversed(list(snapshots))  # Chronological order
    ]
    
    if len(history_data) < 2:
        return {
            'status': 'insufficient_data',
            'message': 'Need more data points for analysis'
        }
    
    # Run analytics
    trend_analysis = analytics_service.analyze_storage_trend(history_data)
    storage_events = analytics_service.detect_storage_events(history_data)
    usage_patterns = analytics_service.get_usage_patterns(history_data)
    
    return {
        'trend_analysis': trend_analysis,
        'storage_events': storage_events,
        'usage_patterns': usage_patterns,
        'data_points': len(history_data)
    }

@router.get("/insights")
async def get_storage_insights(
    hours: int = 24,
    db: AsyncSession = Depends(get_db)
):
    """Get AI-powered storage insights and anomaly detection"""
    analyzer = StorageAnalyzer(db)
    insights = await analyzer.get_storage_insights(hours)
    return insights

@router.get("/external-drives")
async def get_external_drives():
    """Get information about external drives"""
    return storage_service.get_external_drives()

@router.get("/cloud-storage")
async def get_cloud_storage():
    """Get cloud storage folder information"""
    return storage_service.get_cloud_storage()

@router.get("/file-types")
async def get_file_types():
    """Get file count and size by extension"""
    return storage_service.analyze_file_types()
