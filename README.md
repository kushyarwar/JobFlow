# JobFlow

JobFlow is a full-stack, distributed task processing system designed to handle asynchronous jobs like image processing, CSV parsing, and report generation.

## Architecture

- **Frontend**: React + Vite + TailwindCSS. Uses Radix UI for accessible components.
- **Backend**: Node.js + Express API. Manages REST routes, database interactions via Prisma, and real-time updates via Socket.IO.
- **Workers**: Node.js standalone processes using BullMQ to process tasks reliably.
- **Database**: PostgreSQL for persistent storage.
- **Queue / Cache**: Redis for BullMQ jobs and rate limiting.

## Prerequisites

- Node.js (v20+)
- Docker & Docker Compose (for database and redis)

## Quick Start (Development)

1. **Install dependencies**
   ```bash
   npm install
   cd backend && npm install
   cd ../workers && npm install
   ```

2. **Start Infrastructure (Postgres & Redis)**
   ```bash
   docker compose up postgres redis -d
   ```

3. **Configure Environment Variables**
   Copy `.env.example` to `.env` in the root folder, and also to the `backend/` and `workers/` directories. Ensure `DATABASE_URL` and `REDIS_HOST` point to your local containers.

4. **Initialize Database**
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate dev
   ```

5. **Run the Services**
   Open three terminal tabs:
   - **Backend**: `cd backend && npm run dev`
   - **Workers**: `cd workers && npm run dev`
   - **Frontend**: `npm run dev` (from root)

## Docker Production Build

You can run the entire stack via Docker Compose:

```bash
docker compose up --build -d
```

This will build the frontend, backend, workers, and start all required databases.

## License
MIT
