import psutil
import os
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Dict, Optional, Any
from app.models.schemas import StorageInfo, CacheFileInfo
import json

class StorageMonitorService:
    def __init__(self, config_path: str = None):
        if config_path is None:
            # Use absolute path from backend directory
            import os
            backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
            config_path = os.path.join(backend_dir, 'config.json')
        
        with open(config_path, 'r') as f:
            self.config = json.load(f)
    
    def get_storage_info(self) -> StorageInfo:
        """Get current storage information"""
        disk = psutil.disk_usage('/')
        return StorageInfo(
            total_gb=round(disk.total / (1024**3), 2),
            used_gb=round(disk.used / (1024**3), 2),
            free_gb=round(disk.free / (1024**3), 2),
            percent_used=round(disk.percent, 2),
            timestamp=datetime.utcnow()
        )
    
    def should_alert(self, free_gb: float) -> Optional[Dict]:
        """Check if storage level requires alert"""
        if free_gb < self.config['storage']['critical_threshold_gb']:
            return {
                'type': 'critical',
                'message': f'Critical: Only {free_gb:.1f}GB free space remaining!'
            }
        elif free_gb < self.config['storage']['warning_threshold_gb']:
            return {
                'type': 'warning',
                'message': f'Warning: Only {free_gb:.1f}GB free space remaining.'
            }
        return None
    
    def expand_path(self, path: str) -> Path:
        """Expand user paths and environment variables"""
        return Path(os.path.expanduser(os.path.expandvars(path)))
    
    def should_exclude(self, path: Path) -> bool:
        """Check if path should be excluded from scanning"""
        exclude_patterns = self.config['auto_cleanup']['exclude_patterns']
        path_str = str(path)
        
        for pattern in exclude_patterns:
            if pattern in path_str:
                return True
        return False
    
    def categorize_cache_file(self, file_path: Path) -> str:
        """Categorize cache file by location and type"""
        path_str = str(file_path).lower()
        
        if 'browser' in path_str or 'safari' in path_str or 'chrome' in path_str or 'firefox' in path_str:
            return 'browser'
        elif '/logs/' in path_str or path_str.endswith('.log'):
            return 'logs'
        elif 'xcode' in path_str or 'deriveddata' in path_str:
            return 'xcode'
        elif 'npm' in path_str or 'pip' in path_str or '.cache' in path_str:
            return 'package_manager'
        elif '/tmp/' in path_str or 'temp' in path_str:
            return 'temp'
        else:
            return 'system'
    
    def scan_cache_files(self, max_files: int = 50) -> List[CacheFileInfo]:
        """Scan for cache files AND user files - COMPREHENSIVE SCAN"""
        import logging
        logger = logging.getLogger(__name__)
        
        cache_files = []
        
        logger.info(f"🚀 COMPREHENSIVE scan - finding top {max_files} largest deletable files...")
        
        # Scan multiple locations
        scan_locations = [
            ('~/Library/Caches', 'cache', 0.01, 2),  # Cache files, 10KB+, 2 levels
            ('~/Downloads', 'downloads', 5.0, 3),     # Downloads, 5MB+, 3 levels
            ('~/Desktop', 'desktop', 1.0, 2),         # Desktop, 1MB+, 2 levels
            ('~/Documents', 'documents', 10.0, 3),    # Documents, 10MB+, 3 levels
            ('~/Movies', 'media', 100.0, 2),          # Movies, 100MB+, 2 levels
            ('~/Music', 'media', 50.0, 2),            # Music, 50MB+, 2 levels
        ]
        
        for path_str, category, min_size_mb, max_depth in scan_locations:
            safe_path = self.expand_path(path_str)
            if not safe_path.exists():
                continue
            
            logger.info(f"📂 Scanning {path_str} ({category})...")
            cache_files.extend(self._scan_location(safe_path, category, min_size_mb, max_depth, max_files // len(scan_locations)))
        
        safe_paths = self.config['auto_cleanup']['safe_paths']
        logger.info(f"🔍 Total files found before sorting: {len(cache_files)}")
        
        # Only scan first path for speed
        safe_path = self.expand_path(safe_paths[0])
        
        if not safe_path.exists():
            logger.warning(f"Path {safe_path} does not exist")
            return []
        
        logger.info(f"📂 Scanning: {safe_path}")
        
        try:
            # Use os.walk but limit depth to 2 levels
            for root, dirs, files in os.walk(safe_path):
                depth = root[len(str(safe_path)):].count(os.sep)
                if depth > 2:  # Only go 2 levels deep
                    dirs[:] = []
                    continue
                
                if len(cache_files) >= max_files * 3:  # Get 3x then filter
                    break
                
                for filename in files:
                    if len(cache_files) >= max_files * 3:
                        break
                    
                    file_path = Path(root) / filename
                    
                    try:
                        stat = file_path.stat()
                        size_mb = stat.st_size / (1024 * 1024)
                        
                        # Only files >= 0.01 MB (10KB+)
                        if size_mb < 0.01:
                            continue
                        
                        last_accessed = datetime.fromtimestamp(stat.st_atime)
                        category = self.categorize_cache_file(file_path)
                        
                        cache_files.append(CacheFileInfo(
                            path=str(file_path),
                            size_mb=round(size_mb, 2),
                            category=category,
                            last_accessed=last_accessed,
                            auto_delete=True
                        ))
                            
                    except (PermissionError, OSError):
                        continue
                
                if len(cache_files) >= max_files * 3:
                    break
                    
        except (PermissionError, OSError) as e:
            logger.warning(f"⚠️ Cannot access {safe_path}: {e}")
        
        # Sort by size and return top N
        cache_files.sort(key=lambda x: x.size_mb, reverse=True)
        result = cache_files[:max_files]
        logger.info(f"✨ Found {len(result)} large files for cleanup")
        return result
    
    def _scan_location(self, path: Path, category: str, min_size_mb: float, max_depth: int, max_files: int) -> List[CacheFileInfo]:
        """Scan a specific location for files"""
        import logging
        logger = logging.getLogger(__name__)
        files = []
        
        try:
            for root, dirs, filenames in os.walk(path):
                depth = root[len(str(path)):].count(os.sep)
                if depth >= max_depth:
                    dirs[:] = []
                    continue
                
                if len(files) >= max_files:
                    break
                
                for filename in filenames:
                    if len(files) >= max_files:
                        break
                    
                    file_path = Path(root) / filename
                    
                    if self.should_exclude(file_path):
                        continue
                    
                    try:
                        stat = file_path.stat()
                        size_mb = stat.st_size / (1024 * 1024)
                        
                        if size_mb < min_size_mb:
                            continue
                        
                        # Get creation and modification times
                        created_time = datetime.fromtimestamp(stat.st_birthtime if hasattr(stat, 'st_birthtime') else stat.st_ctime)
                        modified_time = datetime.fromtimestamp(stat.st_mtime)
                        accessed_time = datetime.fromtimestamp(stat.st_atime)
                        
                        # Calculate age
                        age_days = (datetime.now() - created_time).days
                        
                        # Determine if auto-deletable
                        auto_delete = category == 'cache' or (age_days > 90 and category in ['downloads', 'desktop'])
                        
                        files.append(CacheFileInfo(
                            path=str(file_path),
                            size_mb=round(size_mb, 2),
                            category=category,
                            last_accessed=accessed_time,
                            created_date=created_time,
                            modified_date=modified_time,
                            age_days=age_days,
                            auto_delete=auto_delete
                        ))
                    except (PermissionError, OSError) as e:
                        continue
        except (PermissionError, OSError) as e:
            logger.warning(f"Cannot access {path}: {e}")
        
        return files
    
    def scan_all_storage(self, max_files: int = 500) -> Dict[str, List[CacheFileInfo]]:
        """Comprehensive storage scan including user files, apps, and duplicates"""
        result = {
            'cache': [],
            'downloads': [],
            'desktop': [],
            'documents': [],
            'applications': [],
            'large_files': [],
            'duplicates': []
        }
        
        # Scan cache (existing functionality)
        result['cache'] = self.scan_cache_files(max_files)
        
        # Scan Downloads
        downloads_path = self.expand_path('~/Downloads')
        if downloads_path.exists():
            result['downloads'] = self._scan_user_folder(downloads_path, 'downloads', max_files=200)
        
        # Scan Desktop
        desktop_path = self.expand_path('~/Desktop')
        if desktop_path.exists():
            result['desktop'] = self._scan_user_folder(desktop_path, 'desktop', max_files=200)
        
        # Scan Documents
        documents_path = self.expand_path('~/Documents')
        if documents_path.exists():
            result['documents'] = self._scan_user_folder(documents_path, 'documents', max_files=200)
        
        # Scan Applications for unused apps
        apps_path = Path('/Applications')
        if apps_path.exists():
            result['applications'] = self._scan_applications(apps_path, max_files=100)
        
        # Find large files across system
        result['large_files'] = self.get_large_files(min_size_gb=0.5, paths=['~/Downloads', '~/Desktop', '~/Documents', '~/Movies', '~/Music'])[:100]
        
        return result
    
    def _scan_user_folder(self, folder_path: Path, category: str, max_files: int = 200) -> List[CacheFileInfo]:
        """Scan a user folder for files"""
        files = []
        try:
            for item in folder_path.rglob('*'):
                if len(files) >= max_files:
                    break
                
                if not item.is_file() or self.should_exclude(item):
                    continue
                
                try:
                    stat = item.stat()
                    size_mb = stat.st_size / (1024 * 1024)
                    
                    # Only include files larger than 1MB
                    if size_mb < 1.0:
                        continue
                    
                    files.append(CacheFileInfo(
                        path=str(item),
                        size_mb=round(size_mb, 2),
                        category=category,
                        last_accessed=datetime.fromtimestamp(stat.st_atime),
                        auto_delete=False  # User files require approval
                    ))
                except (PermissionError, OSError):
                    continue
        except (PermissionError, OSError):
            pass
        
        files.sort(key=lambda x: x.size_mb, reverse=True)
        return files
    
    def _scan_applications(self, apps_path: Path, max_files: int = 100) -> List[CacheFileInfo]:
        """Scan Applications folder"""
        apps = []
        try:
            for item in apps_path.iterdir():
                if len(apps) >= max_files:
                    break
                
                if not item.is_dir() or not str(item).endswith('.app'):
                    continue
                
                try:
                    # Calculate app size
                    total_size = sum(f.stat().st_size for f in item.rglob('*') if f.is_file())
                    size_mb = total_size / (1024 * 1024)
                    
                    if size_mb < 10:  # Skip tiny apps
                        continue
                    
                    apps.append(CacheFileInfo(
                        path=str(item),
                        size_mb=round(size_mb, 2),
                        category='application',
                        last_accessed=datetime.fromtimestamp(item.stat().st_atime),
                        auto_delete=False
                    ))
                except (PermissionError, OSError):
                    continue
        except (PermissionError, OSError):
            pass
        
        apps.sort(key=lambda x: x.size_mb, reverse=True)
        return apps
    
    def get_large_files(self, min_size_gb: float = 1.0, paths: List[str] = None) -> List[CacheFileInfo]:
        """Find large files in specified paths"""
        if paths is None:
            paths = self.config['manual_approval_paths']
        
        large_files = []
        min_size_bytes = min_size_gb * (1024**3)
        
        for path_str in paths:
            path = self.expand_path(path_str)
            
            if not path.exists():
                continue
            
            try:
                for item in path.rglob('*'):
                    if not item.is_file():
                        continue
                    
                    try:
                        stat = item.stat()
                        if stat.st_size >= min_size_bytes:
                            size_mb = stat.st_size / (1024 * 1024)
                            large_files.append(CacheFileInfo(
                                path=str(item),
                                size_mb=round(size_mb, 2),
                                category='large_file',
                                last_accessed=datetime.fromtimestamp(stat.st_atime),
                                auto_delete=False
                            ))
                    except (PermissionError, OSError):
                        continue
            except (PermissionError, OSError):
                continue
        
        large_files.sort(key=lambda x: x.size_mb, reverse=True)
        return large_files[:100]
    
    def safe_delete_file(self, file_path: str) -> bool:
        """Safely delete a file"""
        import logging
        logger = logging.getLogger(__name__)
        
        try:
            path = Path(file_path)
            if not path.exists():
                logger.warning(f"❌ File doesn't exist: {file_path}")
                return False
                
            if not path.is_file():
                logger.warning(f"❌ Not a file: {file_path}")
                return False
            
            # Try to delete
            path.unlink()
            logger.info(f"✅ Deleted: {file_path}")
            
            # Verify deletion
            if path.exists():
                logger.error(f"❌ File still exists after deletion: {file_path}")
                return False
                
            return True
            
        except PermissionError as e:
            logger.error(f"❌ Permission denied: {file_path} - {e}")
            return False
        except OSError as e:
            logger.error(f"❌ OS error deleting {file_path}: {e}")
            return False
        except Exception as e:
            logger.error(f"❌ Unexpected error deleting {file_path}: {e}")
            return False
    
    def get_system_stats(self) -> Dict:
        """Get current system statistics"""
        from app.utils.formatters import format_bytes
        
        # Get memory info
        memory = psutil.virtual_memory()
        memory_used_formatted = format_bytes(memory.used)
        memory_total_formatted = format_bytes(memory.total)
        memory_available_formatted = format_bytes(memory.available)
        
        # Get disk I/O (cumulative since boot)
        disk_io = psutil.disk_io_counters()
        read_formatted = format_bytes(disk_io.read_bytes)
        write_formatted = format_bytes(disk_io.write_bytes)
        
        return {
            'cpu_percent': round(psutil.cpu_percent(interval=1), 1),
            'memory_percent': round(memory.percent, 1),
            'memory': {
                'used_value': memory_used_formatted['value'],
                'used_unit': memory_used_formatted['unit'],
                'total_value': memory_total_formatted['value'],
                'total_unit': memory_total_formatted['unit'],
                'available_value': memory_available_formatted['value'],
                'available_unit': memory_available_formatted['unit'],
                'percent': round(memory.percent, 1)
            },
            'disk_io': {
                'read_value': read_formatted['value'],
                'read_unit': read_formatted['unit'],
                'write_value': write_formatted['value'],
                'write_unit': write_formatted['unit'],
                'description': 'Cumulative since boot'
            }
        }
    
    def get_folder_breakdown(self) -> Dict:
        """Get storage breakdown by major folders - Fast using du command"""
        from app.utils.formatters import format_bytes
        import subprocess
        import time
        import logging
        
        logger = logging.getLogger(__name__)
        breakdown = {}
        home_path = Path.home()
        
        logger.info("🚀 Starting folder breakdown scan...")
        total_start = time.time()
        
        # Only scan key folders
        folders_to_scan = {
            'Applications': '/Applications',
            'Downloads': str(home_path / 'Downloads'),
            'Desktop': str(home_path / 'Desktop'),
            'Documents': str(home_path / 'Documents'),
            'Pictures': str(home_path / 'Pictures'),
            'Movies': str(home_path / 'Movies'),
            'Music': str(home_path / 'Music'),
        }
        
        for folder_name, folder_path in folders_to_scan.items():
            if not Path(folder_path).exists():
                logger.info(f"⏭️  Skipping {folder_name} (not found)")
                continue
            
            try:
                logger.info(f"📂 Scanning: {folder_path}")
                start_time = time.time()
                
                # Use du command - 100x faster than Python recursion
                result = subprocess.run(
                    ['du', '-sk', folder_path],
                    capture_output=True,
                    text=True,
                    timeout=10  # 10 second timeout per folder
                )
                
                elapsed = time.time() - start_time
                
                if result.returncode == 0 and result.stdout:
                    size_kb = int(result.stdout.split()[0])
                    size_bytes = size_kb * 1024
                    
                    formatted = format_bytes(size_bytes)
                    logger.info(f"✅ {folder_name}: {formatted['value']} {formatted['unit']} ({elapsed:.2f}s)")
                    
                    if size_bytes > 1024 * 1024:  # At least 1MB
                        breakdown[folder_name] = {
                            'size_bytes': size_bytes,
                            'size_value': formatted['value'],
                            'size_unit': formatted['unit'],
                            'file_count': 0,
                            'path': folder_path
                        }
                else:
                    logger.warning(f"⚠️  {folder_name}: Failed to scan")
            except subprocess.TimeoutExpired:
                logger.error(f"⏱️  {folder_name}: Timeout after 10s")
                continue
            except Exception as e:
                logger.error(f"❌ {folder_name}: {str(e)}")
                continue
        
        # Calculate total and percentages
        total_bytes = sum(item['size_bytes'] for item in breakdown.values())
        for folder_name in breakdown:
            if total_bytes > 0:
                breakdown[folder_name]['percent'] = round((breakdown[folder_name]['size_bytes'] / total_bytes) * 100, 1)
            else:
                breakdown[folder_name]['percent'] = 0
        
        total_elapsed = time.time() - total_start
        logger.info(f"🎉 Folder scan complete! Total time: {total_elapsed:.2f}s")
        logger.info(f"📊 Found {len(breakdown)} folders totaling {format_bytes(total_bytes)['value']} {format_bytes(total_bytes)['unit']}")
        
        return breakdown
    
    def get_external_drives(self) -> Dict[str, Dict[str, Any]]:
        """Detect and analyze external drives"""
        partitions = psutil.disk_partitions()
        external_drives = {}
        
        for partition in partitions:
            # Skip internal macOS partitions
            if partition.mountpoint in ['/', '/System/Volumes/Data', '/System/Volumes/VM', '/private/var/vm']:
                continue
            if 'System' in partition.mountpoint or 'Preboot' in partition.mountpoint:
                continue
                
            try:
                usage = psutil.disk_usage(partition.mountpoint)
                external_drives[partition.mountpoint] = {
                    'name': partition.mountpoint.split('/')[-1] or partition.mountpoint,
                    'size_gb': round(usage.total / (1024**3), 2),
                    'used_gb': round(usage.used / (1024**3), 2),
                    'free_gb': round(usage.free / (1024**3), 2),
                    'percent': usage.percent,
                    'fstype': partition.fstype
                }
            except Exception:
                continue
                
        return external_drives
    
    def get_cloud_storage(self) -> Dict[str, Dict[str, Any]]:
        """Detect common cloud storage folders"""
        cloud_paths = [
            (Path.home() / "Library" / "CloudStorage", "iCloud"),
            (Path.home() / "Google Drive", "Google Drive"),
            (Path.home() / "Dropbox", "Dropbox"),
            (Path.home() / "OneDrive", "OneDrive"),
            (Path.home() / "Box", "Box"),
        ]
        
        cloud_storage = {}
        for path, name in cloud_paths:
            if path.exists():
                try:
                    size = self._get_folder_size_fast(path)
                    cloud_storage[name] = {
                        'path': str(path),
                        'size_bytes': size,
                        'size_gb': round(size / (1024**3), 2)
                    }
                except Exception:
                    continue
                    
        return cloud_storage
    
    def analyze_file_types(self) -> Dict[str, Dict[str, Any]]:
        """Analyze files by extension (PDF, JPG, etc.)"""
        paths_to_scan = [
            Path.home() / "Documents",
            Path.home() / "Downloads",
            Path.home() / "Desktop",
            Path.home() / "Pictures",
        ]
        
        file_types = {}
        
        for base_path in paths_to_scan:
            if not base_path.exists():
                continue
                
            try:
                for item in base_path.rglob('*'):
                    if item.is_file():
                        ext = item.suffix.lower().lstrip('.')
                        if not ext:
                            ext = 'no_extension'
                        
                        if ext not in file_types:
                            file_types[ext] = {'count': 0, 'size_bytes': 0}
                        
                        try:
                            size = item.stat().st_size
                            file_types[ext]['count'] += 1
                            file_types[ext]['size_bytes'] += size
                        except Exception:
                            continue
            except Exception:
                continue
        
        # Add human-readable sizes
        for ext in file_types:
            size_mb = file_types[ext]['size_bytes'] / (1024**2)
            file_types[ext]['size_mb'] = round(size_mb, 2)
            file_types[ext]['size_gb'] = round(size_mb / 1024, 2)
        
        # Sort by size
        sorted_types = dict(sorted(file_types.items(), 
                                  key=lambda x: x[1]['size_bytes'], 
                                  reverse=True))
        
        return sorted_types
