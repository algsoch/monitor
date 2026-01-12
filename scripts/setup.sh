#!/bin/bash

echo "🚀 Setting up Storage Monitor..."

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required. Please install Python 3.9 or higher."
    exit 1
fi

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required. Please install Node.js 18 or higher."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Setup backend
echo "📦 Setting up backend..."
cd backend

# Create virtual environment
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Create .env file
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "✅ Created .env file"
fi

# Create data directory
mkdir -p data

echo "✅ Backend setup complete"

# Setup frontend
echo "📦 Setting up frontend..."
cd ../frontend

npm install

echo "✅ Frontend setup complete"

cd ..

echo "
🎉 Setup complete!

To start the application:

1. Start the backend:
   cd backend
   source venv/bin/activate
   python -m uvicorn app.main:app --reload

2. In a new terminal, start the frontend:
   cd frontend
   npm run dev

3. Open http://localhost:5173 in your browser

Note: The app will send macOS notifications. You may need to allow notifications in System Preferences.
"
