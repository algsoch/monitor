# macOS Storage Monitor

A professional storage monitoring and cleanup application for macOS with intelligent cache management and real-time notifications.

## 🎥 Demo

Watch the demo: [https://youtu.be/TG_6FhUlWX8](https://youtu.be/TG_6FhUlWX8)

## Features

- **Real-time Storage Monitoring**: Track disk usage changes in real-time
- **Smart Cache Detection**: Automatically identify cache files, temp files, logs, and safe-to-delete items
- **Intelligent Notifications**: Get alerted when storage drops below thresholds
- **Auto-cleanup**: Automatically delete safe files (cache, temp) or with user approval
- **Visual Dashboard**: Modern UI to visualize storage usage and manage files
- **Storage History**: Track storage trends over time
- **Safe Operations**: Never touch system files or project dependencies

## Architecture

```
storage-monitor/
├── backend/              # Python FastAPI backend
│   ├── app/
│   │   ├── api/         # API routes
│   │   ├── services/    # Core business logic
│   │   ├── models/      # Data models
│   │   └── utils/       # Helper functions
│   ├── data/            # SQLite database
│   └── requirements.txt
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── services/    # API client
│   │   ├── styles/      # CSS modules
│   │   └── utils/       # Helper functions
│   └── package.json
└── scripts/             # Installation & setup scripts
```

## Installation

### Prerequisites
- Python 3.9+
- Node.js 18+
- macOS 10.15+

### Quick Start

1. **Clone and setup**
   ```bash
   cd storage-monitor
   chmod +x scripts/setup.sh
   ./scripts/setup.sh
   ```

2. **Start the backend**
   ```bash
   cd backend
   python -m uvicorn app.main:app --reload
   ```

3. **Start the frontend**
   ```bash
   cd frontend
   npm run dev
   ```

4. **Access the dashboard**
   Open http://localhost:5173

## Configuration

Edit `backend/config.json` to customize:
- Storage thresholds for notifications
- Auto-cleanup rules
- Scan intervals
- Safe deletion paths

## Usage

### Auto-cleanup Categories

**Safe (Auto-delete without approval):**
- Browser caches
- System temp files
- Application logs (older than 30 days)
- npm/pip cache
- Xcode derived data

**Requires Approval:**
- Downloads folder items
- Desktop files
- Large media files
- Duplicate files

### Notifications

The app monitors storage and notifies you when:
- Available space drops below 50GB
- Available space drops below 20GB (critical)
- Sudden storage drops (>10GB in short time)
- Large cache accumulation detected

## Security & Safety

- Never deletes system files
- Never touches project dependencies (node_modules, venv)
- All non-cache deletions require user approval
- Maintains deletion logs for recovery information

## Development

```bash
# Backend tests
cd backend
pytest

# Frontend dev mode
cd frontend
npm run dev

# Build for production
npm run build
```

## License

MIT License
