# ML Insights Data Directory

This directory contains logged data from the storage monitor application for future machine learning model training.

## Data Files

### 1. `anomalies.jsonl`
Storage anomalies detected by the analyzer (>10GB changes in <1 hour).

**Fields:**
- `timestamp`: When anomaly was detected
- `change_gb`: Storage change in GB
- `from_gb`: Storage before change
- `to_gb`: Storage after change
- `time_minutes`: Time taken for change
- `type`: 'increase' or 'decrease'
- `severity`: 'high' (>50GB) or 'medium' (>10GB)

**Use Case:** Train model to predict unusual storage behavior patterns.

### 2. `cleanups.jsonl`
User cleanup actions with file deletion details.

**Fields:**
- `timestamp`: When cleanup occurred
- `files_count`: Number of files deleted
- `total_size_mb`: Total size deleted
- `categories`: Dict of category → count
- `user_decision`: 'manual' or 'auto'
- `files`: Array of deleted file details (path, size, category, age)

**Use Case:** Learn user preferences for which files to delete/keep.

### 3. `patterns.jsonl`
7-day storage usage patterns and trends.

**Fields:**
- `period_days`: Analysis period (default 7)
- `samples`: Number of data points
- `average_gb`: Average storage used
- `min_gb`: Minimum storage
- `max_gb`: Maximum storage
- `variance_gb`: Storage variance
- `trend`: 'increasing', 'decreasing', or 'stable'
- `trend_magnitude_gb`: Size of trend

**Use Case:** Predict future storage needs and identify usage habits.

### 4. `file_analysis.jsonl`
Individual file analysis with AI recommendations and user actions.

**Fields:**
- `file_path`: Full path to file
- `size_mb`: File size in MB
- `category`: File category (cache, download, etc.)
- `ai_recommendation`: AI's suggestion (DELETE, KEEP, REVIEW)
- `user_action`: User's actual action ('deleted', 'kept', 'ignored')

**Use Case:** Train model to improve recommendation accuracy based on user behavior.

## Data Format

All files use JSONL (JSON Lines) format - one JSON object per line.

Example:
```json
{"timestamp": "2026-01-12T12:00:00", "type": "anomaly", "data": {...}}
{"timestamp": "2026-01-12T13:00:00", "type": "cleanup", "files_count": 15}
```

## Export for Training

Use the API endpoint to export all data in a single training-ready JSON file:

```bash
curl -X POST http://localhost:8000/api/cache/insights/export
```

This creates a timestamped JSON file with:
```json
{
  "metadata": {
    "exported_at": "2026-01-12T12:00:00",
    "total_records": 1234,
    "statistics": {...}
  },
  "data": [...]
}
```

## Statistics

View current data statistics:

```bash
curl http://localhost:8000/api/cache/insights/stats
```

Returns:
```json
{
  "anomalies": {"count": 5, "size_mb": 0.1, "oldest": "...", "newest": "..."},
  "cleanups": {"count": 23, "size_mb": 0.5, "oldest": "...", "newest": "..."},
  "patterns": {"count": 100, "size_mb": 2.1, "oldest": "...", "newest": "..."},
  "file_analysis": {"count": 450, "size_mb": 5.2, "oldest": "...", "newest": "..."}
}
```

## Future ML Model Training

This data can be used to train models for:

1. **Anomaly Detection**: Predict unusual storage behavior before it happens
2. **Cleanup Recommendations**: Learn which files users typically delete
3. **Storage Forecasting**: Predict when storage will run out
4. **Category Classification**: Improve file categorization accuracy
5. **Auto-cleanup Decision**: Decide which files to auto-delete safely

## Privacy Note

File paths are stored for analysis. Do not share this data publicly without sanitizing sensitive paths.

## Maintenance

Data accumulates over time. Consider:
- Archiving old data after training
- Rotating logs if disk space is limited
- Anonymizing paths before sharing

## Data Size Estimation

- ~1KB per cleanup action
- ~500 bytes per anomaly
- ~300 bytes per pattern
- ~200 bytes per file analysis

With normal usage:
- Daily: ~50-100 KB
- Monthly: ~1.5-3 MB
- Yearly: ~18-36 MB
