# Fiverr Finance Dashboard — Ready for Vercel

## Features Built

### Core (Previously)
- ✅ Dashboard with stat cards (Earnings, Expenses, Profit, Available Balance, Active Orders)
- ✅ Monthly income vs expense bar chart
- ✅ Orders CRUD with 20% fee auto-calculation
- ✅ Profiles page with order/earnings tracking
- ✅ Expenses CRUD with category breakdown
- ✅ Withdrawals page with balance adjustment
- ✅ Password-protected team access
- ✅ Demo data seed (3 orders, 7 profiles)

### New (Phase 2 Additions)
- 🆕 **Client Lifetime Value** — `/clients` page showing repeat vs one-time clients
- 🆕 **Profile Margin %** — profit ÷ earnings per profile (now displayed on Profiles page)
- 🆕 **Expense Category Donut** — pie chart showing Ads, Salary, Software, Device Cost, Other

## Deployment Package

A tarball `fiverr-finance.tar.gz` has been created for Vercel upload.

### Environment Variables Required

| Name | Description | Example |
|---|---|---|
| `DATABASE_URL` | SQLite or Postgres connection | `file:../data.db` or `postgresql://...` |
| `APP_PASSWORD` | Team login password | `my_strong_password_2024` |
| `SESSION_SECRET` | Crypto signing key | `openssl rand -hex 16` |

### Deploy Steps

1. Go to https://vercel.com/dashboard
2. Click "New Project" → "Import Project"
3. Upload `fiverr-finance.tar.gz`
4. In project settings → Environment Variables, add the 3 variables above
5. Deploy!

### Initial Setup

After first deploy:
1. Visit `https://your-app.vercel.app/login`
2. Login with `APP_PASSWORD`
3. Seed demo data: visit `https://your-app.vercel.app/api/demo` (GET)
4. Delete demo data anytime: visit same URL (DELETE)

## Local Development

```bash
cd /c/Users/Win 11/fiverr-finance
npm install
npm run dev    # http://localhost:3000
# Password: changeme (set in .env)
```

## Database

- Default: SQLite file at `prisma/dev.db`
- For Vercel: SQLite persists, but if you notice loss on redeploy, switch to Postgres
- Migrations: `npx prisma migrate dev --name init`

---

**Ready for deployment. Upload `fiverr-finance.tar.gz` to Vercel Dashboard.**