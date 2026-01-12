from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

class StorageInfo(BaseModel):
    total_gb: float
    used_gb: float
    free_gb: float
    percent_used: float
    timestamp: datetime

class CacheFileInfo(BaseModel):
    id: Optional[int] = None
    path: str
    size_mb: float
    category: str
    last_accessed: Optional[datetime] = None
    created_date: Optional[datetime] = None
    modified_date: Optional[datetime] = None
    age_days: Optional[int] = None
    auto_delete: bool = True

class DeletionRequest(BaseModel):
    file_ids: List[int]
    force: bool = False

class StorageAlert(BaseModel):
    type: str  # warning, critical, info
    message: str
    free_gb: float
    timestamp: datetime

class CleanupSummary(BaseModel):
    total_files: int
    total_size_mb: float
    deleted_files: int
    deleted_size_mb: float
    failed_files: int

class SystemStats(BaseModel):
    cpu_percent: float
    memory_percent: float
    disk_io: dict
