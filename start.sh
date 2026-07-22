#!/bin/bash
# Start Wanderlust Vlog — both backend and frontend

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 Starting Wanderlust Vlog..."
echo ""

# Backend
echo "📦 Starting FastAPI backend on http://localhost:8000 ..."
cd "$ROOT/backend"
./venv/bin/uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"

# Wait for backend to be ready
sleep 2

# Frontend
echo "⚡ Starting React frontend on http://localhost:5173 ..."
cd "$ROOT/frontend"
npm run dev &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"

echo ""
echo "✅ Both servers running!"
echo "   🌐 Frontend  → http://localhost:5173"
echo "   🔧 API Docs  → http://localhost:8000/docs"
echo ""
echo "Demo logins:"
echo "   admin / admin123  (admin dashboard access)"
echo "   motoexplorer / moto123"
echo "   wanderlust_zoe / zoe123"
echo ""
echo "Press Ctrl+C to stop both servers."

trap "echo ''; echo 'Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
