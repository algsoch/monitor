from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.services.storage_service import StorageMonitorService
from app.services.ai_service import StorageAnalysisAI
from typing import Dict

router = APIRouter(prefix="/api/comprehensive", tags=["comprehensive"])

storage_service = StorageMonitorService()
ai_service = StorageAnalysisAI()

@router.get("/scan-all")
async def scan_all_storage(analyze: bool = True):
    """Comprehensive storage scan across all categories"""
    all_storage = storage_service.scan_all_storage(max_files=500)
    
    if not analyze:
        return all_storage
    
    # AI analysis for each category
    result = {}
    for category, files in all_storage.items():
        if files:
            files_dict = [
                {
                    'path': f.path,
                    'size_mb': f.size_mb,
                    'category': f.category,
                    'last_accessed': f.last_accessed,
                    'auto_delete': f.auto_delete
                }
                for f in files
            ]
            analyzed = ai_service.batch_analyze_files(files_dict)
            result[category] = analyzed
        else:
            result[category] = []
    
    return result

@router.get("/summary")
async def get_storage_summary():
    """Get summary statistics for all storage categories"""
    all_storage = storage_service.scan_all_storage(max_files=500)
    
    summary = {}
    total_files = 0
    total_size = 0.0
    
    for category, files in all_storage.items():
        count = len(files)
        size = sum(f.size_mb for f in files)
        summary[category] = {
            'file_count': count,
            'total_mb': round(size, 2),
            'avg_mb': round(size / count, 2) if count > 0 else 0
        }
        total_files += count
        total_size += size
    
    summary['total'] = {
        'file_count': total_files,
        'total_mb': round(total_size, 2),
        'total_gb': round(total_size / 1024, 2)
    }
    
    return summary
