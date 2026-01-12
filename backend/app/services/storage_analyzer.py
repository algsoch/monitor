"""Storage change analyzer with AI insights"""
import psutil
from datetime import datetime, timedelta
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.database import StorageSnapshot
from app.services.insight_logger import InsightLogger

class StorageAnalyzer:
    """Analyze storage changes and provide AI insights"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.logger = InsightLogger()
    
    async def detect_anomalies(self, hours=24):
        """Detect unusual storage changes"""
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        
        result = await self.db.execute(
            select(StorageSnapshot)
            .where(StorageSnapshot.timestamp >= cutoff)
            .order_by(StorageSnapshot.timestamp.asc())
        )
        records = result.scalars().all()
        
        if len(records) < 2:
            return []
        
        anomalies = []
        for i in range(1, len(records)):
            prev = records[i-1]
            curr = records[i]
            
            # Calculate change
            gb_change = curr.used_gb - prev.used_gb
            time_diff = (curr.timestamp - prev.timestamp).total_seconds() / 3600  # hours
            
            # Detect significant changes (> 10 GB in < 1 hour)
            if abs(gb_change) > 10 and time_diff < 1:
                anomalies.append({
                    'timestamp': curr.timestamp.isoformat(),
                    'change_gb': round(gb_change, 2),
                    'from_gb': round(prev.used_gb, 2),
                    'to_gb': round(curr.used_gb, 2),
                    'time_minutes': round(time_diff * 60, 1),
                    'type': 'increase' if gb_change > 0 else 'decrease',
                    'severity': 'high' if abs(gb_change) > 50 else 'medium'
                })
        
        return anomalies
    
    async def analyze_storage_pattern(self, days=7):
        """Analyze storage usage patterns"""
        cutoff = datetime.utcnow() - timedelta(days=days)
        
        result = await self.db.execute(
            select(StorageSnapshot)
            .where(StorageSnapshot.timestamp >= cutoff)
            .order_by(StorageSnapshot.timestamp.asc())
        )
        records = result.scalars().all()
        
        if not records:
            return None
        
        # Calculate statistics
        used_values = [r.used_gb for r in records]
        avg_used = sum(used_values) / len(used_values)
        min_used = min(used_values)
        max_used = max(used_values)
        variance = max_used - min_used
        
        # Detect trend
        if len(records) >= 10:
            first_half = sum(used_values[:len(used_values)//2]) / (len(used_values)//2)
            second_half = sum(used_values[len(used_values)//2:]) / (len(used_values) - len(used_values)//2)
            trend = 'increasing' if second_half > first_half else 'decreasing'
            trend_gb = abs(second_half - first_half)
        else:
            trend = 'stable'
            trend_gb = 0
        
        return {
            'period_days': days,
            'samples': len(records),
            'average_gb': round(avg_used, 2),
            'min_gb': round(min_used, 2),
            'max_gb': round(max_used, 2),
            'variance_gb': round(variance, 2),
            'trend': trend,
            'trend_magnitude_gb': round(trend_gb, 2),
            'current_gb': round(records[-1].used_gb, 2),
            'oldest_gb': round(records[0].used_gb, 2),
            'total_change_gb': round(records[-1].used_gb - records[0].used_gb, 2)
        }
    
    def get_possible_causes(self, change_gb: float, change_type: str):
        """Get possible causes for storage changes"""
        causes = []
        
        if change_type == 'decrease':
            if abs(change_gb) > 50:
                causes.append({
                    'cause': 'Large file deletion or cleanup',
                    'examples': ['Time Machine snapshots deleted', 'Large downloads removed', 'Application cache cleared'],
                    'likelihood': 'high'
                })
            if abs(change_gb) > 20:
                causes.append({
                    'cause': 'System snapshot removal',
                    'examples': ['macOS APFS snapshots pruned', 'Local Time Machine snapshots deleted'],
                    'command': 'tmutil listlocalsnapshots /',
                    'likelihood': 'high'
                })
            if abs(change_gb) > 10:
                causes.append({
                    'cause': 'Application uninstall or update',
                    'examples': ['Xcode cache cleared', 'Docker images removed', 'Brew cleanup'],
                    'likelihood': 'medium'
                })
        else:  # increase
            if change_gb > 50:
                causes.append({
                    'cause': 'Large download or file creation',
                    'examples': ['Video download', 'Large dataset', 'VM disk image'],
                    'likelihood': 'high'
                })
            if change_gb > 20:
                causes.append({
                    'cause': 'System backup or snapshot',
                    'examples': ['Time Machine local snapshot', 'System update files'],
                    'likelihood': 'high'
                })
        
        return causes
    
    async def get_storage_insights(self, hours=24):
        """Get comprehensive storage insights"""
        anomalies = await self.detect_anomalies(hours)
        
        # Convert hours to days for pattern analysis
        days = max(1, int(hours / 24))
        pattern = await self.analyze_storage_pattern(days)
        
        # Log anomalies for ML training
        for anomaly in anomalies:
            self.logger.log_anomaly(anomaly)
        
        # Log patterns for ML training
        if pattern:
            self.logger.log_storage_pattern(pattern)
        
        insights = {
            'anomalies': anomalies,
            'pattern': pattern,
            'recommendations': []
        }
        
        # Generate recommendations
        if pattern and pattern['variance_gb'] > 30:
            insights['recommendations'].append({
                'type': 'high_volatility',
                'message': f"Your storage varies by {pattern['variance_gb']}GB - consider monitoring what's changing",
                'action': 'Check ~/Downloads, Time Machine snapshots, and application caches'
            })
        
        if anomalies:
            for anomaly in anomalies:
                if anomaly['type'] == 'decrease':
                    causes = self.get_possible_causes(anomaly['change_gb'], 'decrease')
                    insights['recommendations'].append({
                        'type': 'sudden_decrease',
                        'message': f"Storage dropped by {abs(anomaly['change_gb'])}GB - this was likely intentional or automatic cleanup",
                        'possible_causes': causes,
                        'timestamp': anomaly['timestamp']
                    })
        
        return insights
