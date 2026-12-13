# Khedikar Jewellers — full-stack website

Next.js 16 (App Router) · React · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma · Cloudinary · Razorpay

A database-backed jewellery e-commerce site with a customer storefront and a separate admin dashboard.
Your original single-file site is kept in [`reference/`](reference) and was used as the design/brand reference
(purple + gold palette, Rozha One / Mukta fonts, English + Marathi text, the 18 jewellery photos in `public/img`).

---

## What you get

**Storefront** — Home · About · Showroom · Collections · Catalogue (search, category / metal / price filters, sort, pagination) ·
Product details · Gold & Silver rates (with history and previous-rate comparison) · Jewellery calculator · Cart · Login / Register ·
Customer profile (orders, enquiries, password) · Wishlist · Reviews · Contact · FAQ · Privacy · Terms.

**Admin dashboard (`/admin`)** — overview & recent activity · products (add / edit / delete, multi-image upload, stock, featured, visibility) ·
categories · daily gold/silver rates + history · orders · enquiries & quotations · customers (deactivate / delete / enquiry history) ·
review moderation (approve / reject / reply / remove) · contact messages · website content (homepage banner, promo cards, showroom photos, gallery) ·
shop information (name, owner, phone, WhatsApp, email, address, hours, Google Maps, about, GST).

Everything is stored in PostgreSQL. Nothing (products, rates, reviews, shop details) lives in code.

### Honesty rules built into the app
* **No invented rates.** Until the shop enters a rate, the site says *"Today's rate has not been entered yet — contact the shop"*. If the last entry is not from today (India time), a warning is shown everywhere rates/prices appear.
* **No invented prices.** Price = gold value at today's rate + GST + making charge + hallmarking (gold). A product with no weight or making charge shows **"Price on request"** (the 18 seeded designs start this way, because your reference site had only sample drawings and no weights/prices). Fill in weight, purity and making charge in the admin and the price appears automatically.
* **No invented reviews.** Only reviews from registered customers that you approved are shown; otherwise an empty state.
* **No invented business details.** Phone, WhatsApp, address, hours, owner, email and map start empty and show "not added yet" until you fill them in *Admin → Shop information*. The floating WhatsApp button and all WhatsApp links stay hidden until a WhatsApp number exists.
* **No simulated payments.** Checkout is disabled unless Razorpay keys are set; an order becomes *PAID* only after the Razorpay signature is verified on the server. Without keys, the cart works as a **quotation request** to the shop.

---

## Quick start (local)

Requirements: Node.js 20+ (tested on 24). No PostgreSQL installation needed for local dev.

```powershell
npm install

# 1. Environment
copy .env.example .env
npm run secret            # paste the output into AUTH_SECRET in .env
#    also set ADMIN_EMAIL and ADMIN_PASSWORD (first admin account, min 10 chars)

# 2. Database — terminal A (leave running): starts a real local PostgreSQL on port 5433
npm run db:local

# 3. Terminal B: create tables, load sample data, start the site
npm run db:deploy         # applies prisma/migrations
npm run db:seed           # 14 categories, 18 designs (with your photos), settings row, first admin
npm run dev               # http://localhost:3000
```

Admin: **http://localhost:3000/admin** — log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
First things to do there: **Shop information** (phone, WhatsApp, address, hours, map) → **Gold & silver rates** → each product's weight / purity / making charge.

Prefer your own PostgreSQL (or Neon / Supabase / Railway)? Skip `db:local` and set `DATABASE_URL` in `.env`.
The database **must use UTF-8** (needed for Marathi text).

### Commands

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Development server / production build / run the build |
| `npm run lint` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Unit tests (pricing, calculator maths, validation, WhatsApp links) |
| `npm run test:e2e` | End-to-end API tests against a running server (see below) |
| `npm run db:migrate` | Create a new migration after editing `prisma/schema.prisma` (dev) |
| `npm run db:deploy` | Apply migrations (production / first setup) |
| `npm run db:seed` | Seed categories, sample designs, settings, first admin (safe to re-run) |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run admin:create -- me@x.com "Password123!" "Name"` | Create / reset an admin |
| `npm run secret` | Print a random `AUTH_SECRET` |

**E2E tests:** start the site (`npm run dev` or `npm run build && npm start`), then `npm run test:e2e`.
They exercise registration/login, admin permissions, rate updates, price calculation, product CRUD, upload validation, cart, wishlist, quotations,
review moderation, shop-settings → WhatsApp links, rate limiting and cross-site request blocking. They create `e2e-…` rows; they also enter
test **rates** — clear those in the admin (or reset your DB) before going live.

---

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string (UTF-8 database) |
| `AUTH_SECRET` | yes | ≥ 32 random chars; signs login cookies |
| `NEXT_PUBLIC_SITE_URL` | yes (prod) | Public URL, used in WhatsApp product links & metadata |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | for seeding | First admin account |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | prod | Image storage. If unset, uploads go to `public/uploads` (dev only) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | optional | Enables online payment. Unset = checkout disabled, quotations only |

Secrets are read only on the server; none are exposed to browser code.

---

## What you (the owner) need to provide

1. **Shop details** → Admin → Shop information: owner name, phone, **WhatsApp number**, email, full address, opening hours, Google Maps link + embed URL, about text.
2. **Daily rates** → Admin → Gold & silver rates (every morning).
3. **Per-product data** → weight, gold purity, making charge (% or flat) — or a fixed price. Add real photos.
4. **Showroom photos** → Admin → Website content.
5. **Cloudinary account** (free tier is fine) for production image storage.
6. **Razorpay account** + live keys, only when you want online payments.
7. **Legal review** of the Privacy Policy and Terms pages (they are starter texts) and FAQ policy wording (exchange / returns are intentionally *not* invented).

---

## How prices work

```
The estimate bill is shown in this order on product pages and in the calculator:

1. gold price    = today's rate per gram × weight   (gold rate is per 10 g, silver per kg)
2. GST           = (gold price + making) × GST% / 100   (default 3%, Shop information)
3. making        = gold price × making% / 100       (or a flat ₹ amount)
4. hallmarking   = pieces × (charge + charge × hallmark GST% / 100)   (default ₹75 + 18% on each gold piece)
   total         = 1 + 2 + 3 + 4
```
Hallmarking charge and its GST % are editable in **Admin → Shop information** (set the charge to 0 to leave it out). Silver items have no hallmarking line. The calculator has a "Number of pieces" box; each product counts as 1 piece, and the cart multiplies by quantity. A product with a *fixed price* shows that price as the final, all-inclusive amount.

> `npm run test:e2e` writes test rates, users, reviews and enquiries. Run it against a separate test database, not the live one.
Product rate key: gold 24K/22K/20K/18K → matching rate, silver → silver rate. Updating a rate in the admin re-prices every product, the cart and the calculator immediately.
The calculator, product pages and cart all use the same function (`src/lib/pricing.ts`, unit-tested).

---

## Project structure

```
prisma/                schema.prisma, migrations/, seed.ts
scripts/               local-postgres.ts, create-admin.ts
reference/             your original HTML site (design reference only)
public/img/            your jewellery photographs
src/
  proxy.ts             guards /admin before any page renders
  app/
    layout.tsx         fonts, toasts
    (site)/            public storefront pages + customer pages (cart, account, wishlist…)
    admin/             login + (panel)/ dashboard pages
    api/               route handlers: auth, me, cart, wishlist, enquiries, reviews, contact,
                       calculator, rates, checkout(+verify), admin/*
  components/          reusable UI; components/admin/* for the dashboard
  lib/
    pricing.ts         pure price maths (shared, tested)
    validation.ts      Zod schemas (used by server and forms)
    server/            db, auth/sessions, api wrapper, rate limiter, storage, services (rates, products, cart, reviews, settings, razorpay)
tests/                 pricing.test.ts (unit), e2e.test.ts (API)
```

---

## Security notes

* Passwords hashed with bcrypt (cost 12); constant-time check even for unknown emails; per-IP and per-account login throttling.
* Sessions: signed JWT in `httpOnly`, `SameSite=Lax` (`Secure` in production) cookies. Customers and admins use **separate cookies**; admin sessions last 12 h. Account status is re-checked in the database on every request, so deactivating a user takes effect immediately.
* Role checks on every admin page, layout **and** API route (plus `proxy.ts`). Cross-site mutating requests are rejected (Origin check).
* All input validated server-side with Zod; Prisma parameterises every query.
* Uploads: type detected from file bytes (JPG/PNG/WebP only), ≤ 5 MB, random file names.
* Prices are always recomputed on the server at checkout; payment is marked PAID only after HMAC signature verification.
* Security headers set in `next.config.ts`.

### Known limitations (please read)
* **Razorpay flow is implemented but has not been run against a real Razorpay account** (no credentials were available). The signature-verification logic is unit-tested; test the full flow with Razorpay *test* keys before going live. A Razorpay webhook (to catch payments where the customer closes the browser before verification) is not included.
* The rate limiter is in-memory — correct for one server process. On serverless/multi-instance hosting, replace `src/lib/server/rate-limit.ts` with Redis/Upstash.
* No email/SMS sending (order or enquiry notifications). Enquiries appear in the admin; you can reply via the phone / WhatsApp links shown there. Password reset by email is not included — an admin can reset a customer's access by deleting/deactivating, or you can add an email provider later.
* The cart is tied to a logged-in account (no guest cart).
* Product images seeded from `public/img` are sample photos from your reference site.

---

## Deployment

### Option A — Vercel + managed PostgreSQL (simplest)
1. Create a PostgreSQL database (Neon / Supabase / Railway) with UTF-8 encoding; copy its connection string.
2. Create a Cloudinary account (needed: serverless disks are read-only).
3. Push this folder to GitHub, import it in Vercel, and set all environment variables above (`NEXT_PUBLIC_SITE_URL` = your domain).
4. Build command is already `prisma generate && next build`. After the first deploy run, from your machine with the production `DATABASE_URL`:
   ```powershell
   npm run db:deploy
   npm run db:seed          # or: npm run admin:create -- you@example.com "StrongPassword" "Owner"
   ```
5. Because the in-memory rate limiter is per-instance on serverless, add Upstash/Redis rate limiting for strict protection.

### Option B — VPS (Ubuntu) with PM2 + Nginx
```bash
git clone <repo> && cd khedikar && npm ci
cp .env.example .env   # fill values (DATABASE_URL to your Postgres)
npm run db:deploy && npm run db:seed
npm run build
npm i -g pm2 && pm2 start "npm start" --name khedikar && pm2 save
```
Put Nginx (or Caddy) in front with HTTPS (Let's Encrypt) and `proxy_set_header X-Forwarded-For $remote_addr; proxy_set_header Host $host;`.
Back up the database regularly (`pg_dump`). On a VPS you may keep local `public/uploads`, but Cloudinary is still recommended.

### Before launch checklist
- [ ] Strong `AUTH_SECRET`, strong admin password (change the seed one), HTTPS on
- [ ] Shop information, rates, product weights/purity/making charges, real photos entered
- [ ] Delete any test data (`e2e-…` customers, test rates)
- [ ] Cloudinary configured; Razorpay tested in test mode, then live keys
- [ ] Privacy / Terms / FAQ reviewed by you (and a legal adviser)
