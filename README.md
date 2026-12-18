# کافه رویال — Royal Coffee Platform

A premium Persian/RTL café platform: bilingual storefront (fa/en), online ordering, real payment verification, table reservations, customer accounts, and a role-based admin panel with CMS, coupons, gift cards, loyalty, reports, and audit logs.

Built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Prisma 6**, and **PostgreSQL**.

---

## Features

### Storefront (`/`)
- Persian by default with full RTL layout, optional English; locale stored in a cookie and switched from the header.
- Home page sections driven by database CMS settings: hero, categories, best sellers, offers/banners, about, highlights, approved reviews, gallery, CTA, newsletter, and a quick reservation form.
- Menu with category filter, search, sorting, and pagination; product pages with images, variants, option groups, stock status, approved reviews, and review submission.
- Client-side cart (drawer + `/cart`), server-recalculated checkout quote, coupons, gift cards, loyalty points, delivery/pickup, and guest or logged-in checkout.
- Payments:
  - `ONLINE` → **Zarinpal REST v4** (`request` + server-to-server `verify`). Amounts are sent in IRR (`total × 10`). If `ZARINPAL_MERCHANT_ID` is empty, online payment is hidden.
  - `CASH_ON_DELIVERY` and `PAY_AT_CAFE` → order stays **UNPAID** until an admin marks it paid.
  - No simulated success states exist in the code.
- Table reservations with live availability API, capacity checks, optional table selection, and a database unique hold (`TableBooking`) that prevents double-booking.
- Customer account (`/account`): overview, orders, reservations, addresses, favorites, loyalty ledger, notifications, profile and password.
- Order confirmation page (`/order/[orderNumber]?key=...`) with print-friendly invoice; order tracking (`/track`); about, contact, CMS pages (`/p/[slug]`), QR menu (`/qr`), 404 page.
- SEO: metadata, Open Graph, sitemap, robots, LocalBusiness JSON-LD, optional GA4 via `NEXT_PUBLIC_GA_ID`.

### Admin panel (`/admin`)
- Separate JWT cookie (`rc_admin`), 5 seeded roles and 12 permissions (RBAC).
- Dashboard with real database aggregates (revenue, orders, reservations, pending items, low stock, top products, recent activity, admin notifications).
- Orders list/detail, status & payment transitions, stock/coupon/gift-card restoration on cancel, printable invoice.
- Reservations list/calendar-by-date and status actions; tables CRUD; reservation settings (hours, slot interval, capacity, closed weekdays, holidays, blocked dates).
- Products CRUD with images (Cloudinary upload or local dev upload), variants, option groups, pricing, stock and low-stock notifications; categories CRUD.
- Coupons CRUD, gift cards issue/disable/balance, reviews moderation.
- Customers list and profile (orders, reservations, addresses, loyalty, favorites).
- Sales reports with date range and **CSV export** (`/api/admin/reports/export`).
- CMS editor: home/about/contact/footer/SEO texts, theme colors, highlights, gallery, CMS pages, banners, header/footer navigation, social links.
- Admin & role management, activity log.

---

## Requirements

- Node.js 20+ (tested on Node 26)
- PostgreSQL 14+ (local embedded PostgreSQL 19 is included for development)
- npm, pnpm, or bun (an existing `node_modules` is already installed in this workspace)

## Environment

Copy `.env.example` to `.env` and fill the values. Never commit real secrets.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `APP_URL` | yes | Public origin used for payment callbacks, sitemap and QR (`http://127.0.0.1:3000` in dev) |
| `AUTH_SECRET` | yes (prod) | JWT signing secret, at least 32 random chars |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for seed | Initial super-admin credentials |
| `ZARINPAL_MERCHANT_ID`, `ZARINPAL_SANDBOX` | for online pay | Zarinpal merchant ID (36 chars). Leave empty to disable online payment |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | prod uploads | Signed Cloudinary uploads; local `/public/uploads` is used only in development |
| `RESEND_API_KEY`, `EMAIL_FROM` | optional | Real email notifications via Resend. Without a key, emails are logged, not sent |
| `KAVENEGAR_API_KEY`, `KAVENEGAR_SENDER`, `KAVENEGAR_ADMIN_PHONE` | optional | Real SMS via Kavenegar. Without a key, SMS is logged, not sent |
| `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_USER_ID` | optional | Live Instagram gallery; otherwise CMS gallery is shown |
| `NEXT_PUBLIC_GA_ID` | optional | GA4 measurement ID |

## Local setup (embedded PostgreSQL)

The workspace includes an embedded PostgreSQL script for development on Windows/macOS/Linux.

```bash
# 1. Install dependencies
npm install

# 2. Start local PostgreSQL (port 55432, data in .local-db, UTF-8)
node scripts/pg-local.mjs            # long-running; keep the terminal open, stop with Ctrl+C
#    or: npm run db:local:start

# 3. Apply migrations and seed demo data
node node_modules/prisma/build/index.js migrate deploy
node node_modules/tsx/dist/cli.mjs prisma/seed.ts

# 4. Generate Prisma client (if needed) and start Next.js
node node_modules/prisma/build/index.js generate
node node_modules/next/dist/bin/next dev -H 127.0.0.1 -p 3000
```

For a managed PostgreSQL server, set `DATABASE_URL` and run:

```bash
npx prisma migrate deploy
npm run db:seed
npm run build
npm start
```

> In production set `AUTH_SECRET`, Cloudinary credentials (required for uploads), and `ZARINPAL_MERCHANT_ID` (for online payments). Use HTTPS so auth cookies are `Secure`.

### Demo accounts (from seed)

| Role | Email | Password |
| --- | --- | --- |
| Super Admin (مدیر ارشد) | `admin` (or `admin@royalcoffee.ir`) | `admin123` |
| Store Manager (مدیر فروشگاه) | `store@royalcoffee.ir` | `Royal@12345` |
| Order Manager (مدیر سفارش‌ها) | `orders@royalcoffee.ir` | `Royal@12345` |
| Reservation Manager (مدیر رزرو) | `reservations@royalcoffee.ir` | `Royal@12345` |
| Content Manager (مدیر محتوا) | `content@royalcoffee.ir` | `Royal@12345` |
| Customer (نمونه) | `sara@example.com` | `Customer@123` |

Demo coupons: `WELCOME10`, `ROYAL20`. Demo gift cards: `ROYAL-GIFT-500`, `ROYAL-GIFT-200`.
Change all demo passwords before going live.

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:migrate` | Deploy migrations (`prisma migrate deploy`) |
| `npm run db:seed` | Run `prisma/seed.ts` |
| `npm run db:local:start` | Start local embedded PostgreSQL (long-running; stop with Ctrl+C in its terminal) |
| `npm run db:studio` | Prisma Studio |

Note: if `npm run` shims fail in Git Bash on Windows, run the underlying entrypoint with Node, e.g. `node node_modules/typescript/bin/tsc --noEmit`.

## Security notes

- Passwords hashed with bcrypt (cost 12). Customer and admin sessions use `httpOnly`, `SameSite=Lax` JWT cookies (`rc_session`, `rc_admin`); admin and customer tokens are separated by type.
- Admin APIs check permissions on the server via `requireAdmin(permission)`; layout guards are only a convenience.
- Rate limiting on login, registration, password reset, checkout, reservations, reviews, newsletter, contact, upload.
- Zod validation on every write endpoint; server-side price recalculation (`computeQuote`) at checkout; payment callbacks always verify server-to-server and are idempotent.
- Table double-booking is blocked by a serializable transaction plus a unique `(tableId, date, timeSlot)` constraint in `TableBooking`.
- CSV export escapes cells and neutralizes spreadsheet formula prefixes.
- Security headers configured in `next.config.ts` (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

## Project structure (short)

```
app/(site)/...          Storefront pages (home, menu, product, cart, checkout, reservations, account, auth, order, track, about, contact, p/[slug], qr)
app/admin/...           Admin panel pages
app/api/...             REST route handlers (public, account, admin, payments callback)
components/...          UI, site chrome, product, cart, checkout, reservation, order, contact, account, admin clients
lib/...                 Prisma client, auth, API helpers, validators, pricing, orders, reservations, CMS, i18n, notifications, storage, Zarinpal
prisma/                 Schema, migrations, idempotent seed
scripts/pg-local.mjs    Local embedded PostgreSQL runner
public/images, fonts    Generated photography and local Vazirmatn / Cormorant Garamond fonts
```

## Not verified in this environment

- **Zarinpal online payment**: no merchant ID (`ZARINPAL_MERCHANT_ID` empty), so the real gateway redirect/verify path could not be exercised. The code is complete but needs sandbox/live credentials to test end-to-end.
- **Resend email, Kavenegar SMS, Cloudinary uploads, Instagram token, GA4**: keys are empty; integrations are implemented and fall back to logs/local uploads (cloud uploads and live Instagram are disabled in production without credentials).
- Demo content, products, images and seeded orders exist only as sample data for development.
