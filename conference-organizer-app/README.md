# Conference Organizer – Full‑stack demo (React + Node.js + Prisma/SQLite)

Aplicație web (SPA) pentru organizarea conferințelor științifice, cu trimiterea și aprobarea articolelor.

## Tehnologii
- **Front-end:** React (Vite) – SPA bazat pe componente
- **Back-end:** Node.js + Express – REST API
- **Bază de date relațională:** SQLite (prin **Prisma ORM**)
- **Serviciu extern:** Crossref API (metadate articol după DOI)

## Funcționalități (minime) acoperite
- 3 roluri: **ORGANIZER**, **REVIEWER**, **AUTHOR**
- Organizer: creează conferințe, alocă revieweri, monitorizează articolele
- Author: se înregistrează la conferință, trimite articol, încarcă versiuni noi pe baza feedback‑ului
- La trimitere: se alocă automat **2 revieweri** (dintre cei asignați conferinței)
- Revieweri: aprobă sau cer revizie cu feedback
- Status articol: `PENDING_REVIEW` → `REVISION_REQUESTED` → `APPROVED`

## Rulare locală (dev)

### 1) Back-end
```bash
cd server
npm install
cp .env.example .env
npm run prisma:migrate
npm run seed
npm run dev
```

API pornește pe: `http://localhost:3000`

### 2) Front-end
În alt terminal:
```bash
cd client
npm install
npm run dev
```

UI pornește pe: `http://localhost:5173`

## Conturi demo (seed)
Parolă comună: `password123`

- Organizer: `org1@example.com`
- Reviewer: `rev1@example.com`
- Reviewer: `rev2@example.com`
- Author: `author1@example.com`

## Structură
- `server/` – REST API + Prisma + upload fișiere
- `client/` – React SPA

## Notițe
- Upload-ul de fișiere se face în `server/uploads/` (local).
- Pentru DOI, în UI poți folosi butonul **Fetch from Crossref** (folosește endpoint-ul din backend).
