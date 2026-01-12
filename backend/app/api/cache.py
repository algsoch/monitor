from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from typing import List
from app.database import get_db
from app.models.database import CacheFile, DeletionLog
from app.models.schemas import CacheFileInfo, DeletionRequest, CleanupSummary
from app.services.storage_service import StorageMonitorService
from app.services.notification_service import NotificationService
from app.services.ai_service import StorageAnalysisAI
from app.services.insight_logger import InsightLogger
from datetime import datetime

router = APIRouter(prefix="/api/cache", tags=["cache"])

storage_service = StorageMonitorService()
notification_service = NotificationService()
ai_service = StorageAnalysisAI()
insight_logger = InsightLogger()

# Global progress tracker
scan_progress = {
    "scanning": False,
    "current_file": "",
    "current_path": "",
    "files_found": 0,
    "files_processed": 0,
    "stage": "idle"
}

@router.get("/progress")
async def get_scan_progress():
    """Get current scan progress"""
    return scan_progress

@router.get("/scan", response_model=List[dict])
async def scan_cache_files(analyze: bool = True, db: AsyncSession = Depends(get_db)):
    """Scan for cache and temporary files with AI analysis"""
    import logging
    logger = logging.getLogger(__name__)
    
    global scan_progress
    scan_progress = {
        "scanning": True,
        "current_file": "",
        "current_path": "",
        "files_found": 0,
        "files_processed": 0,
        "stage": "Initializing scanner..."
    }
    
    logger.info("🚀 Starting cache file scan...")
    scan_progress["stage"] = "Scanning filesystem..."
    cache_files = storage_service.scan_cache_files()
    
    # Deduplicate by path
    seen_paths = set()
    unique_files = []
    for cf in cache_files:
        if cf.path not in seen_paths:
            seen_paths.add(cf.path)
            unique_files.append(cf)
    
    scan_progress["files_found"] = len(unique_files)
    logger.info(f"📊 Found {len(unique_files)} unique files to process (removed {len(cache_files) - len(unique_files)} duplicates)")
    cache_files = unique_files
    
    # Clear existing cache entries
    scan_progress["stage"] = "Clearing old data..."
    await db.execute(delete(CacheFile))
    
    # Convert to dict for AI analysis
    scan_progress["stage"] = "Processing files..."
    files_for_analysis = []
    for idx, cf in enumerate(cache_files, 1):
        scan_progress["files_processed"] = idx
        scan_progress["current_file"] = cf.path.split('/')[-1]
        scan_progress["current_path"] = cf.path
        scan_progress["current_size"] = f"{cf.size_mb:.2f} MB"
        scan_progress["current_category"] = cf.category
        
        logger.info(f"📂 [{idx}/{len(cache_files)}] {cf.path}")
        file_dict = {
            'path': cf.path,
            'size_mb': cf.size_mb,
            'category': cf.category,
            'last_accessed': cf.last_accessed,
            'auto_delete': cf.auto_delete
        }
        files_for_analysis.append(file_dict)
    
    logger.info(f"✅ Processed {len(files_for_analysis)} files")
    
    # AI Analysis
    if analyze:
        scan_progress["stage"] = "Running AI analysis..."
        scan_progress["files_processed"] = 0
        logger.info("🤖 Starting AI analysis...")
        analyzed_files = ai_service.batch_analyze_files(files_for_analysis)
        logger.info(f"✅ AI analysis complete for {len(analyzed_files)} files")
    else:
        analyzed_files = files_for_analysis
    
    # Save to database with AI insights
    scan_progress["stage"] = "Saving to database..."
    scan_progress["files_processed"] = 0
    logger.info("💾 Saving results to database...")
    result_files = []
    for idx, file_data in enumerate(analyzed_files, 1):
        scan_progress["files_processed"] = idx
        scan_progress["current_file"] = file_data['path'].split('/')[-1]
        
        if idx % 300 == 0:
            logger.info(f"💾 Saved {idx}/{len(analyzed_files)} files to database...")
        cache_entry = CacheFile(
            path=file_data['path'],
            size_mb=file_data['size_mb'],
            category=file_data['category'],
            last_accessed=file_data.get('last_accessed'),
            file_created=file_data.get('created_date'),
            file_modified=file_data.get('modified_date'),
            age_days=file_data.get('age_days'),
            auto_delete=file_data.get('auto_safe', file_data.get('auto_delete', True))
        )
        db.add(cache_entry)
        await db.flush()
        
        # Add AI analysis to response
        result_files.append({
            'id': cache_entry.id,
            'path': file_data['path'],
            'size_mb': file_data['size_mb'],
            'category': file_data['category'],
            'created_date': file_data.get('created_date'),
            'age_days': file_data.get('age_days'),
            'last_accessed': file_data.get('last_accessed'),
            'auto_delete': file_data.get('auto_safe', file_data.get('auto_delete', True)),
            'ai_recommendation': file_data.get('recommendation', 'REVIEW'),
            'ai_confidence': file_data.get('confidence', 50),
            'ai_risk': file_data.get('risk', 'MEDIUM'),
            'ai_reasoning': file_data.get('reasoning', 'No analysis available'),
            'should_delete': file_data.get('should_delete', False)
        })
    
    await db.commit()
    scan_progress["scanning"] = False
    scan_progress["stage"] = "Complete"
    logger.info(f"✨ Scan complete! Returning {len(result_files)} files")
    return result_files

@router.get("/list", response_model=List[CacheFileInfo])
async def list_cache_files(category: str = None, db: AsyncSession = Depends(get_db)):
    """List cached files from database"""
    query = select(CacheFile)
    if category:
        query = query.where(CacheFile.category == category)
    
    result = await db.execute(query.order_by(CacheFile.size_mb.desc()))
    cache_entries = result.scalars().all()
    
    return [
        CacheFileInfo(
            id=c.id,
            path=c.path,
            size_mb=c.size_mb,
            category=c.category,
            last_accessed=c.last_accessed,
            auto_delete=c.auto_delete
        )
        for c in cache_entries
    ]

@router.post("/cleanup", response_model=CleanupSummary)
async def cleanup_cache(request: DeletionRequest, db: AsyncSession = Depends(get_db)):
    """Delete specified cache files"""
    result = await db.execute(
        select(CacheFile).where(CacheFile.id.in_(request.file_ids))
    )
    files_to_delete = result.scalars().all()
    
    deleted_count = 0
    deleted_size = 0.0
    failed_count = 0
    deleted_files_data = []
    categories_deleted = {}
    
    for file_entry in files_to_delete:
        # Check if auto-delete is allowed or force is enabled
        if not file_entry.auto_delete and not request.force:
            failed_count += 1
            continue
        
        # Attempt to delete
        if storage_service.safe_delete_file(file_entry.path):
            deleted_count += 1
            deleted_size += file_entry.size_mb
            
            # Track for insight logging
            deleted_files_data.append({
                'path': file_entry.path,
                'size_mb': file_entry.size_mb,
                'category': file_entry.category,
                'age_days': (datetime.utcnow() - file_entry.last_accessed).days if file_entry.last_accessed else 0
            })
            
            # Count categories
            categories_deleted[file_entry.category] = categories_deleted.get(file_entry.category, 0) + 1
            
            # Log deletion
            log_entry = DeletionLog(
                file_path=file_entry.path,
                size_mb=file_entry.size_mb,
                category=file_entry.category,
                auto_deleted=file_entry.auto_delete,
                reason="User requested cleanup" if request.force else "Auto cleanup"
            )
            db.add(log_entry)
            
            # Remove from cache table
            await db.delete(file_entry)
        else:
            failed_count += 1
    
    await db.commit()
    
    # Log cleanup action for ML training
    if deleted_count > 0:
        insight_logger.log_cleanup_action(
            files_deleted=deleted_files_data,
            total_size_mb=deleted_size,
            categories=categories_deleted,
            user_decision='manual' if request.force else 'auto'
        )
        
        notification_service.send_cleanup_complete(deleted_count, deleted_size)
    
    return CleanupSummary(
        total_files=len(files_to_delete),
        total_size_mb=sum(f.size_mb for f in files_to_delete),
        deleted_files=deleted_count,
        deleted_size_mb=round(deleted_size, 2),
        failed_files=failed_count
    )

@router.get("/insights/stats")
async def get_insight_statistics():
    """Get statistics about logged insights for ML training"""
    return insight_logger.get_statistics()

@router.post("/insights/export")
async def export_training_data(output_file: str = None):
    """Export all insights as training dataset for ML model"""
    try:
        exported_file = insight_logger.export_for_training(output_file)
        return {
            'status': 'success',
            'file': exported_file,
            'message': f'Training data exported to {exported_file}'
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")

@router.get("/large-files", response_model=List[CacheFileInfo])
async def get_large_files(min_size_gb: float = 1.0):
    """Find large files that require manual approval"""
    return storage_service.get_large_files(min_size_gb)

@router.get("/categories")
async def get_cache_categories(db: AsyncSession = Depends(get_db)):
    """Get cache file categories with sizes"""
    result = await db.execute(select(CacheFile))
    cache_files = result.scalars().all()
    
    categories = {}
    for cf in cache_files:
        if cf.category not in categories:
            categories[cf.category] = {'count': 0, 'size_mb': 0.0}
        categories[cf.category]['count'] += 1
        categories[cf.category]['size_mb'] += cf.size_mb
    
    return categories
