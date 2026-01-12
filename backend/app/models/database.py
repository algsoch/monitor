from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class StorageSnapshot(Base):
    __tablename__ = "storage_snapshots"
    
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    total_gb = Column(Float)
    used_gb = Column(Float)
    free_gb = Column(Float)
    percent_used = Column(Float)

class CacheFile(Base):
    __tablename__ = "cache_files"
    
    id = Column(Integer, primary_key=True, index=True)
    path = Column(String, unique=True, index=True)
    size_mb = Column(Float)
    category = Column(String)  # browser, system, app, logs, downloads, desktop, documents, media
    last_accessed = Column(DateTime)
    file_created = Column(DateTime, nullable=True)
    file_modified = Column(DateTime, nullable=True)
    age_days = Column(Integer, nullable=True)
    auto_delete = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class DeletionLog(Base):
    __tablename__ = "deletion_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    file_path = Column(String)
    size_mb = Column(Float)
    category = Column(String)
    deleted_at = Column(DateTime, default=datetime.utcnow)
    auto_deleted = Column(Boolean)
    reason = Column(Text)

class NotificationLog(Base):
    __tablename__ = "notification_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    message = Column(Text)
    type = Column(String)  # warning, critical, info
    triggered_at = Column(DateTime, default=datetime.utcnow)
    acknowledged = Column(Boolean, default=False)
