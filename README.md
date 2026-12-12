# CampusConnect

**Your Campus. Your Events. Your Experience.**

CampusConnect is a full-stack college event discovery, seat reservation, and campus administration portal built with React, TypeScript, Tailwind CSS, Three.js, Express, and Mongoose/MongoDB.

## Core Capabilities

- **Immersive 3D Campus Showcase**: Hardware-adaptive Three.js scene (`HeroCampusScene`) featuring procedural composite models, floating event cards, mouse parallax, reduced-motion compliance, and software-WebGL frame pacing.
- **Event Discovery & Filtering**: Search across events by title, venue, or organizer; filter by 8 campus categories, date windows, pricing, and open capacity; sort chronologically or by popularity.
- **Atomic Seat Reservation**: Server-side duplicate prevention, deadline validation, and atomic capacity increments prevent overbooking during concurrent registrations.
- **Role-Based Dashboards**:
  - **Student Dashboard**: View reservations, cancel seats, sync to Google Calendar or `.ics`, manage profile details, inspect announcements, and toggle Vibration API haptic feedback.
  - **Admin Console**: Real database analytics, event creation/editing/deletion, Cloudinary poster upload, participant roster inspection, student directory search, and announcement broadcasting.
- **Security**: `bcryptjs` password hashing, JWT authentication via `HttpOnly` cookies and in-memory `Authorization: Bearer` headers, CSRF origin verification, Helmet HTTP headers, rate limiting, and NoSQL operator sanitization.

## Local Development

```bash
npm install
npm run dev
```

The Express + Vite server runs on `http://localhost:3000`.

### First-Run Accounts

- **Demo Student**: `aarav.sharma@campusconnect.edu` / `Student@123`
- **Admin Setup**: If `ADMIN_SEED_PASSCODE` is unset, visit `/admin` (or click **Claim Admin** on `/login`) to initialize the administrator account once. Once claimed, setup locks automatically.

## Environment Configuration

Copy `.env.example` to `.env` and configure credentials as needed:

| Variable | Purpose | Required? |
| --- | --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string (falls back to `.data/campusconnect.json` if unset) | Recommended for production |
| `ADMIN_SEED_PASSCODE` | Seeds `admin@campusconnect.edu` automatically on startup | Optional |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Server-side poster image uploads | Optional |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Transactional registration, reset & broadcast emails | Optional |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional Google Calendar OAuth integration (template links & `.ics` work without keys) | Optional |
| `CORS_ORIGIN` | Comma-separated allowed origins in production | Optional |
| `VITE_API_BASE_URL` | API base URL when frontend and backend are hosted separately | Optional |

## Production Build & Deployment

```bash
npm run build
NODE_ENV=production npm start
```

- **Full-Stack Deployment (Render / Railway / Cloud Run)**: Deploy the repository root with build command `npm install && npm run build` and start command `NODE_ENV=production npm start`, setting `MONGODB_URI` and external API keys in environment secrets.
- **Split Deployment (Vercel Frontend + Render Backend)**: Deploy `dist/` to Vercel with `VITE_API_BASE_URL` pointing to your Render backend URL, and set `CORS_ORIGIN` on the backend to your Vercel domain.
