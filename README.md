# Tw-proiect
1. Informații generale despre proiect

Nume provizoriu aplicație:
ConferenceHub – platformă web pentru organizarea de conferințe științifice

Scop:
Realizarea unei aplicații web de tip Single Page Application (SPA) pentru organizarea de conferințe științifice, care să permită:

gestionarea conferințelor de către organizatori,

înregistrarea autorilor și trimiterea articolelor,

alocarea și gestionarea procesului de review,

urmărirea stării articolelor până la acceptare / respingere.

Aplicația va avea:

Front-end SPA realizat în React.js, bazat pe componente.

Back-end RESTful realizat în Node.js (Express.js).

Bază de date relațională (PostgreSQL) accesată printr-un ORM (Prisma sau Sequelize – se va folosi unul dintre ele, în documentul de față vom nota generic „ORM”).

Aplicația va fi versionată în Git și va fi deploy-uită pe un serviciu cloud (de ex. Render / Railway / Azure / AWS – va fi ales la implementare).

2. Actori și roluri

Aplicația are trei tipuri de utilizatori:

Organizator

Creează și editează conferințe.

Gestionează lista de revieweri pentru fiecare conferință.

Monitorizează starea articolelor (număr, status, autori, review-uri).

Poate stabili decizia finală (acceptat / respins) pentru un articol.

Autor

Creează cont în platformă.

Se înregistrează la una sau mai multe conferințe.

Trimite propuneri de articole (upload fișier, titlu, abstract, cuvinte cheie).

Primește feedback de la revieweri și încarcă versiuni noi ale articolului pe baza feedback-ului.

Reviewer

Primește automat alocări de articole (minim 2 revieweri per articol).

Vizualizează articolele alocate.

Trimite evaluări (scor, comentarii pentru autor, comentarii private pentru organizator).

Marchează articolul ca „aprobat”, „respins” sau „necesită revizuire”.

3. Cerințe funcționale detaliate
3.1. Autentificare și autorizare

Sistemul trebuie să permită:

Înregistrare utilizator cu rol implicit (de exemplu Autor); rolurile pot fi actualizate de un Organizator / Admin.

Autentificare cu email și parolă.

Resetare parolă (minim la nivel de mock – endpoint și flux definit; implementarea reală de email poate fi simplificată).

După autentificare, utilizatorul va primi un token JWT, folosit pentru acces la API.

Accesul la resurse este controlat în funcție de rol:

Endpoint-uri dedicate pentru organizatori (creare conferințe, alocare revieweri).

Endpoint-uri pentru autori (submit articole, versiunile noi).

Endpoint-uri pentru revieweri (review articole).

3.2. Gestionarea conferințelor (rol: Organizator)

Funcționalități:

Creare conferință

Atribute: titlu, acronim, descriere, dată începerii, dată încheierii, deadline trimitere articole, locație (fizică/online), URL site oficial (opțional).

Organizatorul curent devine „owner” al conferinței.

Editare / ștergere conferință

Organizatorul poate modifica detaliile conferinței.

Ștergerea unei conferințe este permisă doar dacă nu are articole sau se definește un comportament clar (ex. arhivare).

Alocare revieweri la conferință

Organizatorul selectează dintre utilizatori pe cei cu rol de Reviewer pentru conferința respectivă.

Se păstrează relația conferință–reviewer (de exemplu, un reviewer poate fi asociat la mai multe conferințe).

Monitorizare conferință

Vizualizare listă articole pentru conferință:

Filtrare după status (trimis, în review, acceptat, respins, în revizuire).

Vizualizare scoruri și decizii.

3.3. Gestionarea autorilor și propunerilor de articole (rol: Autor)

Funcționalități:

Înregistrare la conferință

Autorul poate vedea lista conferințelor disponibile.

Se poate înscrie la o conferință (stocăm relația autor–conferință).

Trimitere propunere de articol

Pentru o conferință la care este înscris, autorul poate:

completa titlu, abstract, cuvinte cheie,

încărca fișier (PDF) cu lucrarea.

La trimiterea articolului:

Se setează statusul inițial (ex. „Trimis” / „În curs de alocare”).

Se declanșează alocarea automată a 2 revieweri pentru articol (vezi 3.4).

Gestionare versiuni articol

Autorul poate vedea feed-back-ul primit de la revieweri.

Dacă statusul este „Necesită revizuire”, autorul poate încărca o nouă versiune a articolului:

Se păstrează istoricul versiunilor (versiune 1, 2, 3…).

Status-ul revine la „În review” după trimiterea unei noi versiuni.

Vizualizare status articol

Autorul poate vedea:

status curent (Trimis, În review, Necesită revizuire, Acceptat, Respins),

istoricul review-urilor și comentariile destinate autorului,

decizia finală.

3.4. Gestionarea procesului de review (rol: Reviewer)

Alocare automată revieweri

La primirea unui nou articol:

Sistemul selectează automat 2 revieweri din lista de revieweri asociați conferinței.

Criterii simple (în prima versiune):

Round-robin / random egal, pentru a distribui relativ uniform articolele.

Verificarea să nu fie același reviewer alocat de două ori pentru același articol.

Se creează entități de tip Review cu status „În așteptare”.

Panou reviewer

Reviewer-ul vede lista de articole alocate:

Titlu, autor(i), data trimiterii, status review.

Poate filtra după conferință și status (de făcut / completat / încheiat).

Trimitere review

Pentru fiecare articol alocat, reviewer-ul poate:

da un scor (ex: 1–5),

scrie comentarii pentru autor,

scrie comentarii private pentru organizator,

propune o decizie: Acceptat / Respins / Necesită revizuire.

După ce toți reviewerii alocați au completat review-ul:

organizatorul poate vedea sinteza și decide decizia finală.

3.5. Managementul statusului articolelor (rol: Organizator)

Organizatorul:

vede toate review-urile unui articol,

poate seta decizia finală (Acceptat sau Respins).

Aplicația actualizează statusul articolului:

„Acceptat” – intră în lista finală a conferinței,

„Respins” – autorul este notificat prin status,

„Necesită revizuire” – autorul poate încărca versiune nouă.

3.6. Cerințe suplimentare (nice-to-have pentru versiuni ulterioare)

(opționale, dar pot fi menționate în specificații)

Sistem de notificări (email / în aplicație) pentru:

alocarea unui nou articol la revieweri,

primirea de feedback de la revieweri de către autor,

schimbarea statusului articolului.

Export liste articole acceptate (ex. CSV).

4. Cerințe non-funcționale

Performanță

Răspunsul API pentru operațiile principale (listare conferințe, listare articole) să fie sub ~500ms în condiții normale.

Scalabilitate

Arhitectură separată front-end / back-end pentru posibilitatea de scalare independentă.

Securitate

Autentificare și autorizare bazată pe token (JWT).

Parolele vor fi stocate hash-uit (ex. bcrypt).

Validarea datelor la nivel de back-end.

Usability

Interfață responsive (utilizabilă pe desktop, tabletă, mobil).

Navigare clară rol-based (organizator / autor / reviewer).

Calitatea codului

Codul va fi organizat pe module/colectii (controllers, services, models, routes).

Standard de numire: camelCase pentru variabile și funcții, PascalCase pentru clase și componente React.

Comentarii pentru clase, funcții și secțiuni de cod mai complexe.

5. Arhitectura și tehnologii
5.1. Arhitectură generală

Client (Front-end):

React.js (SPA)

React Router pentru routing pe client.

Axios / fetch pentru apeluri către API.

Componentizare pe pagini (Dashboard organizator, Dashboard autor, Dashboard reviewer, Login, Register etc.).

Server (Back-end):

Node.js + Express.js

Structură:

routes/ – definiția endpoint-urilor.

controllers/ – logica pentru fiecare resursă.

services/ – logica de business.

models/ – definiții ORM pentru tabele.

middleware/ – autentificare, validare etc.

Baza de date:

Relațională: PostgreSQL

Acces prin ORM (ex. Prisma / Sequelize).

5.2. Model de date (schemă preliminară)

Entități principale (nume tabele între paranteze):

User (users)

id (PK)

name

email (unic)

password_hash

role (enum: ORGANIZER, AUTHOR, REVIEWER)

created_at, updated_at

Conference (conferences)

id (PK)

title

acronym

description

start_date

end_date

submission_deadline

location

website (optional)

owner_id (FK -> users.id)

created_at, updated_at

ConferenceReviewer (conference_reviewers)

id (PK)

conference_id (FK -> conferences.id)

reviewer_id (FK -> users.id)

ConferenceAuthor (conference_authors) – opțional; sau se deduce din articole

id (PK)

conference_id (FK -> conferences.id)

author_id (FK -> users.id)

Article (articles)

id (PK)

conference_id (FK -> conferences.id)

author_id (FK -> users.id)

title

abstract

keywords

current_status (enum: SUBMITTED, IN_REVIEW, REVISION_REQUIRED, ACCEPTED, REJECTED)

created_at, updated_at

ArticleVersion (article_versions)

id (PK)

article_id (FK -> articles.id)

version_number (int)

file_path sau file_url

submitted_at

Review (reviews)

id (PK)

article_id (FK -> articles.id)

reviewer_id (FK -> users.id)

score (int)

comments_for_author (text)

comments_for_organizer (text)

proposed_decision (enum: ACCEPT, REJECT, REVISION)

created_at, updated_at

5.3. API REST (draft)

Exemple de endpoint-uri (nu este listă exhaustivă):

Autentificare

POST /api/auth/register – înregistrare utilizator nou.

POST /api/auth/login – autentificare, returnează JWT.

Conferințe (organizator)

GET /api/conferences – listare conferințe (filtrare după owner / toate).

POST /api/conferences – creare conferință (rol ORGANIZER).

GET /api/conferences/:id – detalii conferință.

PUT /api/conferences/:id – actualizare.

DELETE /api/conferences/:id – ștergere / arhivare.

Revieweri conferință

GET /api/conferences/:id/reviewers – listare revieweri asociați.

POST /api/conferences/:id/reviewers – adăugare reviewer.

DELETE /api/conferences/:id/reviewers/:reviewerId – eliminare reviewer.

Autori & articole

POST /api/conferences/:id/register – înscriere autor la conferință.

POST /api/conferences/:id/articles – trimitere articol (cu upload fișier).

GET /api/conferences/:id/articles – listare articole (organizator: toate; autor: doar ale lui).

GET /api/articles/:id – detalii articol (cu review-uri și versiuni).

POST /api/articles/:id/versions – încărcare versiune nouă (rol: Autor).

Review-uri

GET /api/reviewer/articles – articole alocate reviewer-ului curent.

POST /api/articles/:id/reviews – creare review pentru articolul alocat.

PUT /api/reviews/:id – actualizare review (dacă e permis).

Decizie finală (organizator)

POST /api/articles/:id/final-decision – setare decizie finală (Accept / Reject).

6. Plan de proiect

Proiectul se desfășoară în 3 etape, conform cerințelor:

Etapa 1 – Specificații detaliate & plan de proiect & repo Git

Deadline: 16.11.2025

Livrabile:

Document de specificații detaliate (acest document):

descriere funcționalități, arhitectură, model de date, API.

Plan de proiect:

împărțirea în etape,

definirea task-urilor principale pe front-end & back-end.

Crearea proiectului în Git:

inițializare repository,

structură minimă de directoare,

fișiere de configurare inițiale.

Task-uri Etapa 1

Analiza cerințelor și definirea actorilor și use case-urilor.

Definirea modelului de date relațional.

Definirea draft-ului de API REST.

Alegerea tehnologiilor (React, Node/Express, ORM, DB).

Crearea repository-ului Git și push inițial cu:

README.md (descriere proiect),

.gitignore,

structură goală: backend/, frontend/.

Etapa 2 – Serviciu RESTful funcțional

Deadline: 06.12.2025

Obiective:

Implementarea back-end-ului Node.js cu:

conectare la baza de date,

modele ORM,

endpoint-urile principale pentru:

autentificare,

conferințe,

articole,

review-uri.

Scriere de instrucțiuni de rulare:

cum se instalează dependențele,

cum se pornește serverul,

cum se rulează migrațiile DB.

Etapa 3 – Aplicația completă (frontend + backend + deploy)

Deadline: ultimul seminar (conform planificării cursului)

Obiective:

Implementare front-end SPA în React:

pagini și componente pentru fiecare rol,

consumarea API-ului REST.

Integrarea completă cu back-end-ul.

Deploy:

back-end pe un serviciu cloud,

front-end pe un serviciu static (ex. Netlify / Vercel / etc.) sau același provider.

Demo în cadrul ultimului seminar:

scenariu complet: organizator → creează conferință, alocă revieweri; autor → se înscrie, trimite articol; revieweri → evaluează; organizator → decide.

7. Organizarea repository-ului Git
7.1. Structură repository

Repository-ul Git este deja creat (inițializat) cu structura de bază:

conference-hub/
├── README.md
├── .gitignore
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── index.js
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── middleware/
│   │   └── config/
│   └── ...
└── frontend/
    ├── package.json
    ├── src/
    │   ├── App.jsx
    │   ├── components/
    │   ├── pages/
    │   └── services/
    └── ...


Notă: Numărul minim de fișiere la acest moment poate fi mic (skeleton), structura urmând a fi completată în etapa următoare.

7.2. Link repository Git

Repository Git: https://github.com/USER/conference-hub
(se va înlocui USER cu username-ul real de GitHub / GitLab; cadrul didactic coordonator va fi adăugat ca și contributor / collaborator).

7.3. Strategie de versionare și commit-uri

Ramură principală: main.

Pentru dezvoltare se pot folosi branch-uri tematice:

feature/backend-auth,

feature/frontend-layout,

feature/review-flow etc.

Mesaje de commit:

scurte și descriptive, în engleză sau română, ex.:

Add conference model and migration

Implement basic auth API

Create organizer dashboard layout
