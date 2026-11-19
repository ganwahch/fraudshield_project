# 🛡️ FraudShield — Digital Wallet & Fraud Investigation Console

A full-stack **FinTech / Security** application where customers move simulated funds between wallets, a **rule-based engine automatically flags suspicious transfers**, and fraud **analysts investigate flagged cases** and record outcomes. Admins manage users, wallets, and monitor the whole system.

> **Stack:** React + TypeScript + Vite + Tailwind (frontend) · Node.js + Express + MongoDB/Mongoose (backend) · JWT auth with bcrypt · server-enforced role-based access control.

---

## ✨ Core demonstration (the required end-to-end flow)

1. A **Customer** makes a simulated transfer.
2. The **fraud-rules engine** evaluates it and flags unusual activity (e.g. large amount, high velocity).
3. An **Alert** is raised and an **Investigation Case** is automatically opened.
4. An **Analyst** reviews the case, adds notes, and records the outcome (`fraud` / `legitimate`).
5. Every important action is written to an **Audit Log**.

---

## 👤 User roles

| Role | Can do |
|------|--------|
| **Customer** | Own a wallet, deposit (simulated), send transfers, view personal ledger & spending charts |
| **Analyst** | View all transactions & alerts, work the investigation queue, add case notes, record outcomes |
| **Admin** | Everything analysts can see, plus manage users, freeze/unfreeze wallets & accounts, view audit log |

---

## 🗂️ Project structure

```
fraudshield/
├── server/                 # Backend API (Express + MongoDB)
│   ├── src/
│   │   ├── config/db.js         # MongoDB connection
│   │   ├── models/              # 6 Mongoose schemas
│   │   ├── middleware/          # auth (JWT), roles, validation, errors
│   │   ├── utils/               # fraudRules engine, token, audit helpers
│   │   ├── controllers/         # business logic
│   │   ├── routes/              # REST endpoints
│   │   ├── seed/seed.js         # demo/seed data
│   │   ├── app.js               # express app + middleware
│   │   └── server.js            # entry point
│   ├── .env.example
│   └── package.json
│
└── client/                 # Frontend (React + Vite + TS + Tailwind)
    ├── src/
    │   ├── lib/                 # axios api client + helpers
    │   ├── context/            # AuthContext (login state)
    │   ├── components/         # Layout, ProtectedRoute, UI, TransactionList
    │   ├── pages/
    │   │   ├── customer/       # Dashboard, Transfer, Transactions
    │   │   ├── analyst/        # Dashboard, CaseQueue, CaseDetail, AllTransactions
    │   │   ├── admin/          # Dashboard, Users, Wallets, Audit
    │   │   └── shared/         # AlertsPage
    │   ├── App.tsx             # routes
    │   └── main.tsx            # providers
    ├── .env.example
    └── package.json
```

---

## 🧩 Database collections (MongoDB)

| Collection | Purpose |
|------------|---------|
| **User** | Accounts with role (customer/analyst/admin) and status |
| **Wallet** | One per customer; holds simulated balance |
| **Transaction** | The ledger: deposits, transfer_out, transfer_in |
| **Alert** | A single suspicious-activity flag on a transaction |
| **InvestigationCase** | Analyst work item (notes, status, outcome) |
| **AuditLog** | Permanent trail of important actions |

---

## 🚨 Fraud rules

Implemented in [`server/src/utils/fraudRules.js`](server/src/utils/fraudRules.js). Thresholds are configurable via environment variables.

| Rule | Trigger | Severity |
|------|---------|----------|
| `LARGE_AMOUNT` | Single transfer ≥ 50,000 | high |
| `VELOCITY` | More than 5 transfers in 60 seconds | medium |
| `HOURLY_TOTAL` | Outgoing total in the last hour ≥ 100,000 | high |
| `NEW_ACCOUNT_LARGE` | Account < 24h old sending a sizeable amount | medium |

Each rule adds to a **risk score**, which sets the case priority.

---

## 🔐 Security & engineering quality

- Passwords hashed with **bcrypt** (never stored in plain text).
- **JWT** tokens for stateless auth; every protected route checks the token.
- **Server-enforced RBAC** — a customer cannot reach analyst/admin endpoints (returns `403`).
- **Ownership isolation** — a user can only touch their own wallet.
- **Atomic balance updates** — the debit uses a single conditional `$inc` (`balance ≥ amount`) so overdrafts and race conditions are impossible, even without multi-document transactions.
- Simulated funds only — **no real payment credentials** anywhere.
- Centralized error handling, request validation, CORS, env-based config.

---

## 🚀 Getting started (local)

### Prerequisites
- Node.js 18+ and npm
- MongoDB running locally **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) connection string

### 1) Backend

```bash
cd server
cp .env.example .env         # then edit .env with your values
npm install
npm run seed                 # loads demo data + test accounts
npm run dev                  # starts API on http://localhost:5001
```

### 2) Frontend

```bash
cd client
cp .env.example .env         # VITE_API_URL should point at the backend
npm install
npm run dev                  # starts UI on http://localhost:5173
```

Open the UI URL printed in the terminal and log in with a test account below.

---

## 🧪 Test accounts (seeded)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@fraudshield.com` | `admin123` |
| Analyst | `analyst@fraudshield.com` | `analyst123` |
| Customer | `alice@fraudshield.com` | `customer123` |
| Customer | `bob@fraudshield.com` | `customer123` |

> **Try the demo flow:** log in as Alice → *Send Money* → send **60,000** to `bob@fraudshield.com` → it gets flagged → log in as the Analyst → open the case in the queue → add a note → record the outcome.

---

## 📡 API documentation

Full endpoint reference: [`docs/API.md`](docs/API.md). Summary:

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | public | Create account |
| POST | `/api/auth/login` | public | Login, returns JWT |
| GET | `/api/auth/me` | any | Current user |
| GET | `/api/wallet/me` | customer | My wallet |
| POST | `/api/wallet/deposit` | customer | Simulated top-up |
| GET | `/api/wallet` | admin | All wallets |
| PATCH | `/api/wallet/:id/status` | admin | Freeze/unfreeze wallet |
| POST | `/api/transfers` | customer | Make a transfer (runs fraud rules) |
| GET | `/api/transactions/me` | any | My ledger (search/filter/paginate) |
| GET | `/api/transactions` | analyst/admin | All transactions |
| GET | `/api/alerts` | analyst/admin | List alerts |
| PATCH | `/api/alerts/:id` | analyst/admin | Resolve alert |
| GET | `/api/cases` | analyst/admin | Investigation queue |
| GET | `/api/cases/:id` | analyst/admin | Case detail |
| POST | `/api/cases/:id/notes` | analyst/admin | Add note |
| PATCH | `/api/cases/:id` | analyst/admin | Update status/outcome |
| GET | `/api/dashboard/customer` | customer | Customer KPIs + chart |
| GET | `/api/dashboard/analyst` | analyst/admin | Analyst KPIs |
| GET | `/api/dashboard/admin` | admin | System KPIs |
| GET | `/api/users` | admin | List users |
| PATCH | `/api/users/:id/status` | admin | Freeze/activate user |
| GET | `/api/users/audit-logs` | admin | Audit trail |

---

## 📦 Deployment

- **Database:** MongoDB Atlas (free tier). Put the connection string in the backend `MONGODB_URI`.
- **Backend:** Render / Railway / Fly.io — set all `.env` variables, start command `npm start`.
- **Frontend:** Vercel / Netlify — set `VITE_API_URL` to the deployed backend URL + `/api`, build command `npm run build`, output `dist`.

---

## 📸 Screenshots

_Add screenshots of: Login, Customer dashboard, Send money (flagged result), Analyst case detail, Admin dashboard._

## 🎥 Walkthrough

_Add a 3–5 minute recorded walkthrough link here._

---

## ⚠️ Notes

- `.env` files are **git-ignored** — never commit secrets.
- All money is **simulated**; there are no real financial integrations.
