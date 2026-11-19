# FraudShield API Reference

Base URL (local): `http://localhost:5001/api`

All protected endpoints require an `Authorization` header:

```
Authorization: Bearer <JWT_TOKEN>
```

Errors are returned as JSON: `{ "message": "..." }` (plus a `422`-style `errors` array for validation failures).

---

## Auth

### POST `/auth/register`
Create a new account (role can be `customer` or `analyst`; admin is seed-only).

**Body**
```json
{ "name": "Jane", "email": "jane@example.com", "password": "secret1", "role": "customer" }
```
**201 Response**
```json
{ "user": { "_id": "...", "name": "Jane", "role": "customer" }, "token": "eyJ..." }
```

### POST `/auth/login`
**Body**
```json
{ "email": "alice@fraudshield.com", "password": "customer123" }
```
**200 Response** — `{ "user": {...}, "token": "eyJ..." }`

### GET `/auth/me`
Returns the current user. Requires auth.

---

## Wallet

### GET `/wallet/me` — _customer_
Returns the caller's wallet.
```json
{ "_id": "...", "balance": 1000, "currency": "PKR", "status": "active" }
```

### POST `/wallet/deposit` — _customer_
Simulated top-up. **Body** `{ "amount": 10000 }` → returns updated wallet.

### GET `/wallet` — _admin_
All wallets with populated owner info.

### PATCH `/wallet/:id/status` — _admin_
Freeze/unfreeze a wallet (and its owner). **Body** `{ "status": "frozen" }`.

---

## Transfers & Transactions

### POST `/transfers` — _customer_
Moves simulated funds, runs the fraud engine, and opens a case if flagged.

**Body**
```json
{ "toEmail": "bob@fraudshield.com", "amount": 60000, "description": "rent" }
```
**201 Response**
```json
{
  "message": "Transfer completed but flagged for review.",
  "transaction": { "_id": "...", "amount": 60000, "status": "flagged" },
  "newBalance": 40000,
  "flagged": true,
  "riskScore": 40,
  "flags": [{ "ruleCode": "LARGE_AMOUNT", "message": "Large transfer of 60000 (threshold 50000).", "severity": "high" }],
  "case": { "caseNumber": "CASE-1002", "priority": "high" }
}
```
**Error cases:** `400` insufficient balance / self-transfer, `404` recipient not found, `403` frozen wallet.

### GET `/transactions/me` — _any logged-in user_
Query params: `page`, `limit`, `type`, `flagged=true`, `q` (search).
```json
{ "items": [ ... ], "total": 12, "page": 1, "pages": 2 }
```

### GET `/transactions` — _analyst/admin_
Same shape, across all users (owner is populated).

---

## Alerts

### GET `/alerts` — _analyst/admin_
Query: `status` (`open`/`resolved`), `severity`. Returns an array of alerts.

### PATCH `/alerts/:id` — _analyst/admin_
**Body** `{ "status": "resolved" }`.

---

## Investigation Cases

### GET `/cases` — _analyst/admin_
Query: `status`, `priority`, `outcome`, `page`, `limit`. Paginated.

### GET `/cases/:id` — _analyst/admin_
Full case with populated `transaction`, `alerts`, `customer`, `assignedAnalyst`, and `notes`.

### POST `/cases/:id/notes` — _analyst/admin_
**Body** `{ "text": "Contacted the customer, looks legitimate." }`
Auto-assigns the analyst and moves the case to `in_review`.

### PATCH `/cases/:id` — _analyst/admin_
Record the decision. **Body** (any of):
```json
{ "status": "resolved", "outcome": "fraud", "priority": "high" }
```

---

## Dashboards (KPIs derived from MongoDB)

### GET `/dashboard/customer` — _customer_
```json
{
  "balance": 1000, "totalSent": 5000, "totalReceived": 1200,
  "transactionCount": 8, "flaggedCount": 1,
  "spendingChart": [{ "date": "2026-11-13", "total": 300 }],
  "recent": [ ... ]
}
```

### GET `/dashboard/analyst` — _analyst/admin_
```json
{ "openCases": 2, "inReview": 1, "resolved": 5, "openAlerts": 3,
  "priorityChart": [{ "priority": "high", "count": 2 }], "queue": [ ... ] }
```

### GET `/dashboard/admin` — _admin_
```json
{ "totalUsers": 4, "roleChart": [...], "systemBalance": 85000,
  "totalTransactions": 20, "flaggedTransactions": 2,
  "outcomeChart": [...], "volumeChart": [...] }
```

---

## Users (admin)

### GET `/users`
Query: `role`, `q`, `page`, `limit`. Paginated.

### PATCH `/users/:id/status`
**Body** `{ "status": "frozen" }`.

### GET `/users/audit-logs`
Recent audit entries (latest 50).

---

## Health

### GET `/health`
`{ "status": "ok", "service": "FraudShield API" }` — no auth required.
