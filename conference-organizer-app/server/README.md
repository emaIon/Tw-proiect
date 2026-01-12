# Server (Node.js + Express + Prisma)

## Setup
```bash
npm install
cp .env.example .env
npm run prisma:migrate
npm run seed
npm run dev
```

## Endpoints (principale)
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/conferences` (list public)
- `POST /api/conferences` (ORGANIZER)
- `POST /api/conferences/:id/reviewers` (ORGANIZER)
- `POST /api/conferences/:id/register` (AUTHOR)
- `POST /api/submissions` (AUTHOR, upload)
- `POST /api/submissions/:id/version` (AUTHOR, upload)
- `GET /api/reviewer/assignments` (REVIEWER)
- `POST /api/reviewer/assignments/:id/review` (REVIEWER)
- `GET /api/external/crossref/works/:doi` (metadate DOI, serviciu extern)

## Upload
Fișierele se salvează în `uploads/` (local).
