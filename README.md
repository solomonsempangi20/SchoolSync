# SchoolSync

SchoolSync is a mobile-first school operations platform for:

- Timetable generation with clash-free scheduling
- Parent-teacher communication
- Meeting scheduling
- Announcements and school updates

## Recommended stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand
- Backend: Node.js, Express, TypeScript, Socket.io
- Database: PostgreSQL
- Infrastructure: Docker and Docker Compose

## Repository layout

```text
apps/
  web/       React web application
  api/       Express API and Socket.io server
packages/
  shared/    Shared types and utilities
docker-compose.yml
docs/
  ARCHITECTURE.md
```

## Quick start

### Prerequisites

- Node.js 20+
- npm 10+
- Docker with Docker Compose

### Run the API and database

```bash
docker compose up -d postgres
cd apps/api
npm install
cp .env.example .env
npm run dev
```

### Run the web application

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:5173. The API runs at http://localhost:3001.

## MVP scope

1. Admin timetable setup and clash-free timetable generation
2. Calendar-friendly timetable export
3. Parent-teacher conversations
4. Local chat caching and responsive mobile UI
