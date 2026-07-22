# Wanderlust Vlog — Frontend

React frontend for the Wanderlust travel & riding vlog platform. Handles video browsing, playback, authentication, commenting, and an admin dashboard — all backed by the FastAPI backend.

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 19 |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Routing | React Router v7 |
| Server State | TanStack Query (React Query) v5 |
| HTTP Client | Axios |
| Notifications | react-hot-toast |
| Icons | lucide-react |
| Date Formatting | date-fns |

---

## Project Structure

```
frontend/
├── src/
│   ├── api/
│   │   ├── client.js        # Axios instance with JWT interceptor
│   │   ├── auth.js          # Auth API calls (register, login, me)
│   │   └── videos.js        # Videos, comments, likes API calls
│   ├── components/
│   │   ├── Navbar.jsx        # Sticky nav with search, user menu, mobile menu
│   │   ├── Footer.jsx        # Site footer with links and social icons
│   │   ├── VideoCard.jsx     # Reusable video thumbnail card
│   │   ├── VideoPlayer.jsx   # YouTube iframe / HTML5 video player
│   │   └── Comments.jsx      # Comment list + compose form
│   ├── context/
│   │   └── AuthContext.jsx   # Auth state (user, signIn, signOut)
│   ├── pages/
│   │   ├── Home.jsx          # Landing page — hero, categories, featured, recent
│   │   ├── Videos.jsx        # Paginated video grid with search and filters
│   │   ├── VideoDetail.jsx   # Single video — player, meta, comments, related
│   │   ├── Login.jsx         # Sign-in form with split-panel layout
│   │   ├── Register.jsx      # Registration form with split-panel layout
│   │   ├── About.jsx         # About page — team, values, stats
│   │   └── Admin.jsx         # Admin dashboard — stats + video management table
│   ├── App.jsx               # Route definitions
│   ├── main.jsx              # React root, providers (QueryClient, Auth, Toaster)
│   └── index.css             # Tailwind imports + base resets
├── vite.config.js            # Vite config — Tailwind plugin + API proxy
├── package.json
└── index.html
```

---

## Prerequisites

- **Node.js 18+** — check with `node --version`
- **npm 9+** — check with `npm --version`
- **Backend running** on `http://localhost:8000` (see backend README)

---

## Setup

### 1. Clone the repository

```bash
git clone <repo-url>
cd vlogging_website/frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the API proxy (already set)

`vite.config.js` proxies `/api` and `/uploads` to the backend automatically during development — no `.env` file needed for local dev:

```js
server: {
  proxy: {
    '/api': 'http://localhost:8000',
    '/uploads': 'http://localhost:8000',
  },
}
```

If your backend runs on a different port, update the proxy target in `vite.config.js`.

### 4. Start the development server

```bash
npm run dev
```

The app will be available at **http://localhost:5173**

> Make sure the FastAPI backend is running first — the frontend fetches all data from it.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR on port 5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run oxlint |

---

## Pages & Routes

| Route | Page | Auth Required |
|---|---|---|
| `/` | Home — hero, categories, featured videos | — |
| `/videos` | All videos — search, filter, paginate | — |
| `/videos?category=riding` | Pre-filtered by category | — |
| `/videos?search=himalaya` | Pre-filled search | — |
| `/videos/:id` | Video detail — player, comments, related | Like/comment requires auth |
| `/login` | Sign in | — |
| `/register` | Create account | — |
| `/about` | About the platform | — |
| `/admin` | Admin dashboard | Admin only |

---

## Features

### Video Browsing
- Responsive grid with thumbnail hover animations
- YouTube `maxresdefault` thumbnails fetched automatically from `youtube_id`
- Category chips, full-text search, and URL-synced filters
- Pagination with page numbers

### Video Detail
- YouTube iframe embed (or HTML5 `<video>` fallback)
- View counter incremented on each page load (server-side)
- Like / unlike toggle with optimistic UI
- One-click share — copies URL to clipboard
- Comments: post, display, delete (own or admin)
- Related videos sidebar by category

### Authentication
- JWT stored in `localStorage`, attached via Axios interceptor
- Automatic sign-out on 401 response
- Protected routes redirect unauthenticated users to `/login`
- Demo accounts shown on the login page for quick testing

### Admin Dashboard (`/admin`)
- Visible only to users with `is_admin: true`
- Stats overview: videos, views, users, comments, likes
- Full video table with thumbnail preview
- Inline create / edit modal (title, description, YouTube ID, category, tags, featured toggle)
- Delete with confirmation

### Design System
- Dark theme: `#0d0d0d` background, `#1a1a1a` cards, `#f97316` (orange) accent
- Scroll-aware sticky navbar with backdrop blur
- Custom orange scrollbar
- Smooth hover transitions and subtle lift animations on cards

---

## Environment Variables

No `.env` file is needed for local development — the Vite proxy handles API routing. For a production deployment, set the API base URL directly in `src/api/client.js`:

```js
// src/api/client.js
const api = axios.create({ baseURL: 'https://api.yourdomain.com' })
```

Or use Vite's `VITE_` env prefix and a `.env.production` file:

```ini
# .env.production
VITE_API_BASE_URL=https://api.yourdomain.com
```

Then update `client.js`:

```js
const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api' })
```

---

## Production Build

```bash
npm run build
```

Output goes to `dist/`. Serve it with any static host (nginx, Vercel, Netlify, Cloudflare Pages):

**nginx example:**

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/wanderlust/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;  # SPA fallback
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:8000;
    }
}
```

---

## Connecting to a Different Backend

1. Update the Vite proxy in `vite.config.js` to point to your backend host
2. For production, update the `baseURL` in `src/api/client.js`

---

## Demo Accounts

Use these on the login page to explore the app without registering:

| Username | Password | Access |
|---|---|---|
| `admin` | `admin123` | Full admin dashboard |
| `motoexplorer` | `moto123` | Creator account |
| `wanderlust_zoe` | `zoe123` | Creator account |
