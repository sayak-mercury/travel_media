# Wanderlust Vlog

A full-stack vlogging platform for travel and motorcycle adventure content. Built with **React + Vite** on the frontend and **Python FastAPI** on the backend.

---

## Quick Start

```bash
# Clone
git clone <repo-url>
cd vlogging_website

# One-command start (runs both servers)
./start.sh
```

| Service | URL |
|---|---|
| App | http://localhost:5173 |
| API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |

---

## Project Layout

```
vlogging_website/
├── backend/          # FastAPI — REST API, auth, database
│   ├── README.md     # Backend setup guide
│   └── ...
├── frontend/         # React + Vite — UI
│   ├── README.md     # Frontend setup guide
│   └── ...
└── start.sh          # Starts both servers concurrently
```

---

## Full Setup (Manual)

### Requirements

- Python 3.10+
- Node.js 18+
- npm 9+

### Backend

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
pip install "pydantic[email]"

# Seed the database with demo data
python seed.py

# Start the API server
uvicorn main:app --reload --port 8000
```

### Frontend

Open a second terminal:

```bash
cd frontend

npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Accounts

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin — access to `/admin` dashboard |
| `motoexplorer` | `moto123` | Creator |
| `wanderlust_zoe` | `zoe123` | Creator |

These are pre-filled as one-click shortcuts on the login page.

---

## Feature Overview

| Feature | Details |
|---|---|
| Video browsing | Grid with search, category filters, pagination |
| Video playback | YouTube embed or HTML5 video |
| Likes & comments | Auth-gated, optimistic UI |
| User auth | JWT — register, login, persistent session |
| Admin dashboard | Stats, video CRUD with modal form |
| Responsive design | Mobile-first, dark adventure theme |
| API docs | Auto-generated Swagger at `/docs` |

---

## Detailed Documentation

- [Backend README](./backend/README.md) — API reference, endpoints, models, production notes
- [Frontend README](./frontend/README.md) — Routes, components, build and deployment guide
