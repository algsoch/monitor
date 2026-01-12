#!/bin/bash

# Start backend in background
echo "Starting backend..."
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --reload &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend
echo "Starting frontend..."
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo "
✅ Application started!
Backend PID: $BACKEND_PID
Frontend PID: $FRONTEND_PID

Access the dashboard at: http://localhost:5173

To stop the application:
kill $BACKEND_PID $FRONTEND_PID
"

# Keep script running
wait
