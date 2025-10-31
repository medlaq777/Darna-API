# Darna-API

Lightweight GraphQL API for the Darna project (Express + Apollo Server + Socket.IO + Prisma + MinIO).

## What this repo contains

- Express-based HTTP API with an Apollo GraphQL server mounted at `/graphql`.
- Socket.IO integration (available in resolver context as `io`).
- Authentication (Google OAuth + JWT).
- MinIO integration for file uploads (pre-signed URLs).
- Prisma client for database access (the project uses a MongoDB connection string in `.env`).

## Quick start (development)

1. Install dependencies

```powershell
npm install
```

2. Create a `.env` file in the project root (there is no `.env.example` in the repo—copy your local variables).

3. Run in development mode (uses `tsx` to run TypeScript directly):

```powershell
npm run dev
```

By default the server serves the GraphQL endpoint at `http://localhost:<PORT>/graphql`. The `PORT` value is read from your configuration (commonly `API_PORT` in the `.env`).

## Production build

1. Compile TypeScript

```powershell
npm run build
```

2. Run the compiled server

```powershell
npm start
```

## Docker

This repository includes a `Dockerfile` and `docker-compose.yml`. To run using Docker Compose:

```powershell
docker-compose up --build
```

Note: when running MinIO inside Docker the API should use the MinIO service name (usually `minio`) as the host (see `.env` below).

## Important environment variables

The project uses a `.env` file. Key variables (seen in one example `.env` in this repo) include:

- `DATABASE_URL` — MongoDB connection string used by Prisma.
- `API_PORT` — Port the Express server listens on (the code reads a config value; set `API_PORT` or `PORT` accordingly).
- `JWT_SECRET`, `JWT_EXPIRES_IN` — JWT configuration.
- Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CLIENT_CALLBACK_URL`.

MinIO (object storage) variables:

- `MINIO_ROOT_USER` and `MINIO_ROOT_PASSWORD` — credentials for local MinIO server (used in docker-compose).
- `MINIO_ENDPOINT` — host for MinIO (use `minio` when using Docker Compose, or `localhost` for local access).
- `MINIO_PORT` — typically `9000`.
- `MINIO_USE_SSL` — true/false.
- `MINIO_BUCKET_NAME` — bucket the API will use.
- `MINIO_PUBLIC_URL` — base public URL for MinIO access (used to construct access URLs).

The server attempts to ensure the bucket exists on startup via `ensureBucketExists()`.

## GraphQL and Socket.IO

- GraphQL endpoint: `/graphql`.
- Apollo context includes: `user` (from auth header), `prisma` (Prisma client), and `io` (Socket.IO server) — resolvers can use `io` to emit events.

## Prisma

The project includes Prisma. After changing the schema or when setting up locally you should run:

```powershell
npx prisma generate
```

If you use migrations for your database you can follow Prisma docs for `migrate` or `db push` (note: the project uses MongoDB — check Prisma docs for the recommended flow).

## Useful scripts

- `npm run dev` — development server (TypeScript run via `tsx`).
- `npm run build` — compile TypeScript.
- `npm start` — run compiled server from `dist/`.

## Troubleshooting

- If the server fails to access MinIO when running inside Docker, ensure `MINIO_ENDPOINT` is the Docker service name (not `localhost`).
- If Prisma cannot connect, double-check `DATABASE_URL` and that your DB is reachable from your environment.
- If ports are already in use, change `API_PORT`/`PORT` in `.env`.

## Notes

- The project uses modern ESM modules (`type: "module"` in `package.json`).
- Some secrets and credentials are present in the repository's example `.env` (remove or rotate them if they are real).

---

If you want, I can add a `.env.example` file with the variable names used in this README, or wire up a short `Makefile` / `scripts` to simplify local setup.
