"""Storage analytics and ML predictions"""
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List
from sklearn.linear_model import LinearRegression
import psutil

class StorageAnalytics:
    def __init__(self):
        self.model = LinearRegression()
    
    def analyze_storage_trend(self, history_data: List[Dict]) -> Dict:
        """Analyze storage trends and predict future usage"""
        if len(history_data) < 5:
            return {
                'trend': 'insufficient_data',
                'prediction': None,
                'insights': ['Need more data points for analysis']
            }
        
        # Extract timestamps and used storage
        timestamps = []
        used_storage = []
        
        for entry in history_data:
            if isinstance(entry, dict):
                timestamps.append(entry.get('timestamp'))
                used_storage.append(entry.get('used_gb', 0))
        
        # Convert to hours since first measurement
        first_time = datetime.fromisoformat(timestamps[0].replace('Z', '+00:00'))
        hours = [(datetime.fromisoformat(t.replace('Z', '+00:00')) - first_time).total_seconds() / 3600 
                 for t in timestamps]
        
        X = np.array(hours).reshape(-1, 1)
        y = np.array(used_storage)
        
        # Train model
        self.model.fit(X, y)
        
        # Predict next 7 days
        last_hour = hours[-1]
        future_hours = [last_hour + (i * 24) for i in range(1, 8)]
        future_X = np.array(future_hours).reshape(-1, 1)
        predictions = self.model.predict(future_X)
        
        # Calculate trend
        slope = self.model.coef_[0]
        gb_per_day = slope * 24
        
        # Determine trend type
        if abs(gb_per_day) < 0.1:
            trend = 'stable'
        elif gb_per_day > 0:
            trend = 'increasing'
        else:
            trend = 'decreasing'
        
        # Generate insights
        insights = self._generate_insights(gb_per_day, used_storage, predictions)
        
        # When will storage be full?
        disk = psutil.disk_usage('/')
        total_gb = disk.total / (1024**3)
        current_used = used_storage[-1]
        space_left = total_gb - current_used
        
        days_until_full = None
        if gb_per_day > 0.1:
            days_until_full = int(space_left / gb_per_day)
        
        return {
            'trend': trend,
            'gb_per_day': round(gb_per_day, 2),
            'prediction_7days': round(predictions[-1], 2),
            'days_until_full': days_until_full,
            'insights': insights,
            'current_used_gb': round(current_used, 2),
            'total_gb': round(total_gb, 2),
            'predictions': [
                {
                    'days_ahead': i + 1,
                    'predicted_used_gb': round(pred, 2)
                }
                for i, pred in enumerate(predictions)
            ]
        }
    
    def _generate_insights(self, gb_per_day: float, history: List[float], predictions: List[float]) -> List[str]:
        """Generate human-readable insights"""
        insights = []
        
        if gb_per_day > 1:
            insights.append(f"⚠️ Storage increasing rapidly: {abs(gb_per_day):.1f} GB/day")
            insights.append("💡 Recommendation: Run cleanup soon")
        elif gb_per_day > 0.5:
            insights.append(f"📈 Storage growing: {gb_per_day:.1f} GB/day")
        elif gb_per_day > 0.1:
            insights.append(f"📊 Slow growth: {gb_per_day:.1f} GB/day")
        elif gb_per_day < -0.1:
            insights.append(f"✅ Storage decreasing: {abs(gb_per_day):.1f} GB/day freed")
        else:
            insights.append("✓ Storage stable")
        
        # Check volatility
        if len(history) > 5:
            changes = [history[i] - history[i-1] for i in range(1, len(history))]
            volatility = np.std(changes)
            
            if volatility > 2:
                insights.append("⚡ High volatility detected - frequent large changes")
            elif volatility < 0.5:
                insights.append("📌 Low volatility - consistent usage pattern")
        
        return insights
    
    def detect_storage_events(self, history_data: List[Dict]) -> List[Dict]:
        """Detect significant storage events (large additions/deletions)"""
        events = []
        
        for i in range(1, len(history_data)):
            prev = history_data[i-1]
            curr = history_data[i]
            
            change = curr.get('used_gb', 0) - prev.get('used_gb', 0)
            
            if abs(change) > 2:  # More than 2GB change
                event_type = 'addition' if change > 0 else 'deletion'
                events.append({
                    'timestamp': curr.get('timestamp'),
                    'type': event_type,
                    'size_gb': round(abs(change), 2),
                    'before_gb': round(prev.get('used_gb', 0), 2),
                    'after_gb': round(curr.get('used_gb', 0), 2)
                })
        
        return events[-20:]  # Last 20 events
    
    def get_usage_patterns(self, history_data: List[Dict]) -> Dict:
        """Analyze usage patterns by time of day"""
        if len(history_data) < 24:
            return {'status': 'insufficient_data'}
        
        # Group by hour of day
        hourly_activity = {i: [] for i in range(24)}
        
        for i in range(1, len(history_data)):
            timestamp = datetime.fromisoformat(history_data[i]['timestamp'].replace('Z', '+00:00'))
            hour = timestamp.hour
            
            change = history_data[i]['used_gb'] - history_data[i-1]['used_gb']
            if abs(change) > 0.1:  # Significant change
                hourly_activity[hour].append(abs(change))
        
        # Calculate average activity per hour
        peak_hours = []
        for hour, changes in hourly_activity.items():
            if changes:
                avg_change = np.mean(changes)
                if avg_change > 0.5:
                    peak_hours.append({
                        'hour': hour,
                        'avg_change_gb': round(avg_change, 2),
                        'occurrences': len(changes)
                    })
        
        peak_hours.sort(key=lambda x: x['avg_change_gb'], reverse=True)
        
        return {
            'peak_hours': peak_hours[:5],  # Top 5 peak hours
            'total_hours_analyzed': sum(1 for h in hourly_activity.values() if h)
        }
