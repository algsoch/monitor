"""Insight logger for ML model training - stores all storage analysis data"""
import json
import os
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List
import hashlib

class InsightLogger:
    """Log storage insights and patterns for future ML model training"""
    
    def __init__(self, log_dir: str = None):
        if log_dir is None:
            # Store in backend/data/ml_insights/
            base_dir = Path(__file__).parent.parent.parent
            log_dir = base_dir / "data" / "ml_insights"
        else:
            log_dir = Path(log_dir)
        
        self.log_dir = log_dir
        self.log_dir.mkdir(parents=True, exist_ok=True)
        
        # Different log files for different data types
        self.anomaly_log = self.log_dir / "anomalies.jsonl"
        self.cleanup_log = self.log_dir / "cleanups.jsonl"
        self.pattern_log = self.log_dir / "patterns.jsonl"
        self.file_analysis_log = self.log_dir / "file_analysis.jsonl"
    
    def log_anomaly(self, anomaly_data: Dict[str, Any]):
        """Log detected storage anomalies"""
        entry = {
            'timestamp': datetime.utcnow().isoformat(),
            'type': 'anomaly',
            'data': anomaly_data,
            'id': self._generate_id(anomaly_data)
        }
        self._append_to_file(self.anomaly_log, entry)
    
    def log_cleanup_action(self, 
                          files_deleted: List[Dict[str, Any]], 
                          total_size_mb: float,
                          categories: Dict[str, int],
                          user_decision: str = 'manual'):
        """Log user cleanup actions for learning preferences"""
        entry = {
            'timestamp': datetime.utcnow().isoformat(),
            'type': 'cleanup',
            'files_count': len(files_deleted),
            'total_size_mb': total_size_mb,
            'categories': categories,
            'user_decision': user_decision,
            'files': [
                {
                    'path': f['path'],
                    'size_mb': f['size_mb'],
                    'category': f.get('category', 'unknown'),
                    'age_days': f.get('age_days', 0)
                }
                for f in files_deleted
            ],
            'id': self._generate_id({'timestamp': datetime.utcnow().isoformat(), 'files': len(files_deleted)})
        }
        self._append_to_file(self.cleanup_log, entry)
    
    def log_storage_pattern(self, pattern_data: Dict[str, Any]):
        """Log detected usage patterns"""
        entry = {
            'timestamp': datetime.utcnow().isoformat(),
            'type': 'pattern',
            'data': pattern_data,
            'id': self._generate_id(pattern_data)
        }
        self._append_to_file(self.pattern_log, entry)
    
    def log_file_analysis(self, 
                         file_path: str,
                         size_mb: float,
                         category: str,
                         ai_recommendation: str,
                         user_action: str = None):
        """Log individual file analysis for training recommendation model"""
        entry = {
            'timestamp': datetime.utcnow().isoformat(),
            'type': 'file_analysis',
            'file_path': file_path,
            'size_mb': size_mb,
            'category': category,
            'ai_recommendation': ai_recommendation,
            'user_action': user_action,  # 'deleted', 'kept', 'ignored'
            'id': self._generate_id({'path': file_path, 'timestamp': datetime.utcnow().isoformat()})
        }
        self._append_to_file(self.file_analysis_log, entry)
    
    def get_training_dataset(self, data_type: str = 'all') -> List[Dict[str, Any]]:
        """Retrieve logged data for ML model training"""
        datasets = {
            'anomalies': self.anomaly_log,
            'cleanups': self.cleanup_log,
            'patterns': self.pattern_log,
            'file_analysis': self.file_analysis_log
        }
        
        if data_type == 'all':
            all_data = []
            for log_file in datasets.values():
                all_data.extend(self._read_jsonl(log_file))
            return all_data
        elif data_type in datasets:
            return self._read_jsonl(datasets[data_type])
        else:
            return []
    
    def get_statistics(self) -> Dict[str, Any]:
        """Get statistics about logged data"""
        stats = {}
        
        for name, log_file in [
            ('anomalies', self.anomaly_log),
            ('cleanups', self.cleanup_log),
            ('patterns', self.pattern_log),
            ('file_analysis', self.file_analysis_log)
        ]:
            if log_file.exists():
                data = self._read_jsonl(log_file)
                stats[name] = {
                    'count': len(data),
                    'size_mb': log_file.stat().st_size / (1024 * 1024),
                    'oldest': data[0]['timestamp'] if data else None,
                    'newest': data[-1]['timestamp'] if data else None
                }
            else:
                stats[name] = {'count': 0, 'size_mb': 0, 'oldest': None, 'newest': None}
        
        return stats
    
    def _append_to_file(self, filepath: Path, entry: Dict[str, Any]):
        """Append JSON entry to file (JSONL format)"""
        with open(filepath, 'a') as f:
            f.write(json.dumps(entry) + '\n')
    
    def _read_jsonl(self, filepath: Path) -> List[Dict[str, Any]]:
        """Read JSONL file"""
        if not filepath.exists():
            return []
        
        data = []
        with open(filepath, 'r') as f:
            for line in f:
                if line.strip():
                    data.append(json.loads(line))
        return data
    
    def _generate_id(self, data: Dict[str, Any]) -> str:
        """Generate unique ID for entry"""
        data_str = json.dumps(data, sort_keys=True)
        return hashlib.md5(data_str.encode()).hexdigest()[:16]
    
    def export_for_training(self, output_file: str = None) -> str:
        """Export all data in format ready for ML training"""
        if output_file is None:
            output_file = self.log_dir / f"training_data_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json"
        else:
            output_file = Path(output_file)
        
        all_data = self.get_training_dataset('all')
        stats = self.get_statistics()
        
        export_data = {
            'metadata': {
                'exported_at': datetime.utcnow().isoformat(),
                'total_records': len(all_data),
                'statistics': stats
            },
            'data': all_data
        }
        
        with open(output_file, 'w') as f:
            json.dump(export_data, f, indent=2)
        
        return str(output_file)
