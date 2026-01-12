"""Background tasks for periodic storage monitoring"""
import asyncio
import logging
from datetime import datetime
from app.database import AsyncSessionLocal
from app.models.database import StorageSnapshot
from app.services.storage_service import StorageMonitorService

logger = logging.getLogger(__name__)
storage_service = StorageMonitorService()

async def save_storage_snapshot():
    """Save current storage snapshot to database"""
    try:
        async with AsyncSessionLocal() as db:
            storage_info = storage_service.get_storage_info()
            
            snapshot = StorageSnapshot(
                total_gb=storage_info.total_gb,
                used_gb=storage_info.used_gb,
                free_gb=storage_info.free_gb,
                percent_used=storage_info.percent_used,
                timestamp=storage_info.timestamp
            )
            
            db.add(snapshot)
            await db.commit()
            
            logger.info(f"📸 Storage snapshot saved: {storage_info.used_gb:.2f} GB used ({storage_info.percent_used:.1f}%)")
    except Exception as e:
        logger.error(f"Failed to save storage snapshot: {e}")

async def periodic_storage_monitor():
    """Monitor storage every 5 minutes"""
    logger.info("🚀 Starting periodic storage monitor (every 5 minutes)")
    
    while True:
        try:
            await save_storage_snapshot()
            await asyncio.sleep(300)  # 5 minutes
        except Exception as e:
            logger.error(f"Error in periodic monitor: {e}")
            await asyncio.sleep(60)  # Retry after 1 minute on error
