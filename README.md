# PromptToInvoice

AI-powered invoice generator. Describe an invoice in plain text, Google Gemini turns it into a structured invoice, and you edit, preview, print and manage it.

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS 3 → http://localhost:5173
- **Backend:** Node.js + Express 5, MongoDB (Mongoose), JWT auth, Google Gemini → http://localhost:4000

```
PromptToInvoice/
├── package.json   # root scripts: run backend + frontend together
├── backend/       # Express API (server.js, routes/, controllers/, models/, middleware/, uploads/)
├── frontend/      # Next.js app (app/, components/, context/, lib/, assets/)
└── docs/          # architecture, backend, frontend, data model, AI flow, verification
```

Developer documentation is in [`docs/`](docs/architecture.md); start with `architecture.md`.

## Prerequisites

- Node.js 20+ and npm
- A MongoDB database: local (`mongodb://127.0.0.1:27017`) or MongoDB Atlas
- A Google Gemini API key from https://aistudio.google.com (only needed for AI generation)

## 1. Configure the backend

Create `backend/.env` (copy `backend/.env.example`):

```env
JWT_SECRET=any_long_random_string
MONGODB_URI=mongodb://127.0.0.1:27017/PromptToInvoice
GEMINI_API_KEY=your_gemini_api_key_here
```

| Variable | Required | Default if missing |
|---|---|---|
| `JWT_SECRET` | yes, outside local testing | an insecure development secret |
| `MONGODB_URI` | no | `mongodb://127.0.0.1:27017/PromptToInvoice` |
| `GEMINI_API_KEY` | for AI generation only | AI endpoint returns an error |

The frontend needs no `.env` file. The API address `http://localhost:4000` is set directly in the code.

## 2. Install dependencies (once)

From the project root:

```bash
npm run install:all
```

This installs the root, `backend/` and `frontend/` packages.

## 3. Run both apps

From the project root, with one command:

```bash
npm run dev
```

This uses `concurrently` to start the backend (`node server.js` on port 4000) and the frontend (`next dev` on port 5173) in one terminal.

Open http://localhost:5173, sign up, and start creating invoices.

### Or run them in two terminals

```bash
# Terminal 1: backend
cd backend
npm start        # or: npm run dev  (auto-restart with nodemon)

# Terminal 2: frontend
cd frontend
npm run dev
```

## Other commands

| Where | Command | What it does |
|---|---|---|
| `frontend/` | `npm run build` | Production build |
| `frontend/` | `npm start` | Serve the production build on port 5173 |
| `frontend/` | `npm run lint` | ESLint (Next.js core-web-vitals rules) |
| `backend/` | `npm run dev` | Backend with nodemon auto-reload |

There is no automated test suite.

## API endpoints

Every route except register and login, and `POST /api/ai/generate`, needs `Authorization: Bearer <token>`.

**Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`

**Invoices:** `GET /api/invoices` (query: `status`, `invoiceNumber`, `search`), `GET /api/invoices/:id`, `POST /api/invoices`, `PUT /api/invoices/:id`, `DELETE /api/invoices/:id`. `:id` can be a Mongo ObjectId or an invoice number.

**Business profile:** `GET /api/businessProfile/me`, `POST /api/businessProfile`, `PUT /api/businessProfile/:id` (multipart; files `logoName`, `stampName`, `signatureNameMeta`)

**AI:** `POST /api/ai/generate` with body `{ "prompt": "..." }`, returns invoice JSON

Uploaded images are saved in `backend/uploads/` and served at `/uploads/<file>`.

## Troubleshooting

- **Port already in use (Windows):** `netstat -ano | findstr :4000`, then `taskkill /PID <PID> /F`. Ports are fixed: 4000 in `backend/server.js`, 5173 in `frontend/package.json`. The backend CORS setting only allows `http://localhost:5173`.
- **"DB connection failed":** the backend exits if it cannot reach MongoDB. Check `MONGODB_URI`, and for Atlas, check that your IP is on the allowlist.
- **AI errors:** the response includes an `errorType` (`INVALID_KEY`, `LEAKED_KEY`, `QUOTA_EXCEEDED`, `MODEL_NOT_FOUND`). Replace or check your Gemini key in `backend/.env`, then restart the backend.
- **Signed out unexpectedly:** tokens last 7 days, and changing `JWT_SECRET` invalidates existing tokens.

## License

MIT
# promptToInvoice
"# Invoice-generator" 
