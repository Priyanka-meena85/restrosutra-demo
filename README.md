# QRSeva — Complete Restaurant OS
**Tagline:** *Ek QR Se Pura Restaurant Chalega, Ek Login Se Saari Branches*

Production-ready multi-branch Restaurant POS, QR Ordering, Kitchen Display System (KDS), Razorpay/UPI Split Billing, n8n + Google Sheets + WhatsApp Cloud API Automation, and Super Admin SaaS platform.

## Tech Stack
- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend & ORM:** Next.js API Routes + Prisma ORM + PostgreSQL (Supabase / Neon compatible)
- **Auth & Security:** NextAuth.js (Password + Email OTP + Google OAuth), RBAC (`SUPER_ADMIN`, `OWNER`, `BRANCH_MANAGER`, `KITCHEN_STAFF`, `WAITER`), `bcryptjs`, Zod validation, Rate Limiting, Haversine 100m GPS verification, Audit Logs, PostgreSQL RLS (`prisma/rls.sql`)
- **Payments:** Razorpay (Test/Live toggle) + Dynamic UPI Intent QR + Split Billing
- **Realtime:** Built-in SSE Event Bus (`/api/realtime/stream`) + optional Supabase Realtime
- **Automation:** n8n workflow (`n8n/qrseva-workflow.json`), Google Sheets sync, Meta WhatsApp Cloud API

## Demo Credentials (Spice Garden)
- **Owner (All Branches):** `owner@spicegarden.com` / `demo1234`
- **Purani Branch Manager:** `manager.purani@spicegarden.com` / `demo1234`
- **Purani Kitchen (KDS):** `kitchen.purani@spicegarden.com` / `demo1234`
- **Waiter Ali (Purani):** `ali@spicegarden.com` / `demo1234`
- **Super Admin (SaaS):** `admin@qrseva.in` / `admin1234`

## Quick Start (Local)
1. Copy `.env.example` to `.env` and set your PostgreSQL `DATABASE_URL` & `NEXTAUTH_SECRET`.
2. Install dependencies & push schema:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
3. Run the dev server:
   ```bash
   npm run dev
   ```
4. Open:
   - Home & Portals: `http://localhost:3000`
   - Purani Branch Table 1 QR Menu: `http://localhost:3000/menu/purani-branch/1`
   - Mall Branch Table 1 QR Menu: `http://localhost:3000/menu/mall-branch/1`
   - Kitchen Display (KDS): `http://localhost:3000/kds`
   - Owner Multi-Branch Dashboard: `http://localhost:3000/owner`

## Deploy to Vercel + Supabase
1. Create a Supabase project and copy `DATABASE_URL` (pooled) and `DIRECT_URL` (session/direct).
2. Run `npx prisma db push`, `npm run db:seed`, and apply `prisma/rls.sql` in Supabase SQL Editor.
3. Import repo in Vercel, add all keys from `.env.example`, and deploy.
