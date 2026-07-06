# 💰 WhatsApp Budget Tracker

Track your expenses by texting a WhatsApp bot. Visualize your spending on a beautiful dashboard. Get AI-powered savings suggestions.

> **Dev fallback included**: You don't need WhatsApp or Twilio to develop/test. Use the `/chat` UI to exercise the exact same parsing and categorization pipeline.

---

## Stack

| Layer | Tech |
|---|---|
| Backend | Node.js + TypeScript + Express |
| ORM | Prisma |
| Database | PostgreSQL |
| Frontend | React + Vite + Recharts |
| WhatsApp | Twilio (optional) |

---

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL running locally (or Docker: `docker run --name pgbudget -e POSTGRES_PASSWORD=secret -p 5432:5432 -d postgres`)

### 1. Backend setup

```bash
cd backend

# Copy env file and configure DATABASE_URL
cp .env.example .env
# Edit .env: set DATABASE_URL=postgresql://postgres:secret@localhost:5432/budget_tracker

# Run database migrations + seed
npx prisma migrate dev --name init
npm run prisma:seed

# Start backend (port 3001)
npm run dev
```

### 2. Frontend setup

```bash
cd frontend
npm run dev
# Opens at http://localhost:5173
```

### 3. Test the round-trip

1. Open http://localhost:5173/chat
2. Type `dining 100` → bot replies "Logged ₹100 under Food ✅"
3. Open http://localhost:5173/ → see updated dashboard

---

## Message Format

| Input | What happens |
|---|---|
| `dining 100` | ₹100 expense → Food |
| `spent 350 on groceries` | ₹350 expense → Food |
| `uber 60 yesterday` | ₹60 expense → Travel (yesterday's date) |
| `salary 75000` | ₹75,000 income → Income |
| `received 5000 freelance` | ₹5,000 income → Income |
| `summary` | This month's income/expense/net |
| `report` | Category breakdown |
| `help` | Usage examples |

---

## API Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/webhook/message` | Twilio WhatsApp webhook |
| `POST` | `/webhook/dev` | Dev web-chat fallback |
| `GET/POST` | `/api/transactions` | List / create transactions |
| `PATCH/DELETE` | `/api/transactions/:id` | Edit / delete |
| `GET/POST` | `/api/categories` | List / add categories |
| `GET` | `/api/dashboard/summary` | Income, expense, net, savings rate |
| `GET` | `/api/dashboard/by-category` | Spend breakdown by category |
| `GET` | `/api/dashboard/trend` | Time-series data |
| `GET` | `/api/suggestions` | AI savings suggestions |
| `POST` | `/api/import` | CSV import |
| `GET` | `/api/export` | CSV export |

---

## Twilio WhatsApp Setup (optional)

1. Create a Twilio account → [console.twilio.com](https://console.twilio.com)
2. Enable the WhatsApp Sandbox
3. Set in `.env`:
   ```
   TWILIO_ACCOUNT_SID=ACxxxxx
   TWILIO_AUTH_TOKEN=xxxxx
   TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
   WHATSAPP_ALLOWLIST=+91XXXXXXXXXX
   ```
4. Use ngrok (`ngrok http 3001`) to expose your backend
5. Set webhook URL in Twilio: `https://your-ngrok.ngrok.io/webhook/message`

---

## CSV Import Format

```csv
date,amount,type,note
2024-01-15,500,expense,Swiggy lunch
2024-01-15,75000,income,Monthly salary
2024-01-16,200,expense,Uber to office
```

---

## Project Structure

```
whatsapp-budget-tracker/
├── backend/
│   ├── prisma/schema.prisma    # DB schema
│   ├── prisma/seed.ts          # Categories + sample data
│   └── src/
│       ├── index.ts            # Express app
│       ├── services/           # parser, categorizer, transactions, dashboard, suggestions
│       ├── routes/             # webhook, transactions, categories, dashboard, suggestions, import/export
│       └── lib/                # prisma singleton, twilio client
└── frontend/
    └── src/
        ├── api/client.ts       # Typed fetch wrappers
        ├── components/         # SummaryCards, Charts, Table, ChatWidget, Layout
        └── pages/              # Dashboard, Transactions, Chat
```
