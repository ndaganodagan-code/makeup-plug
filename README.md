# The Makeup Plug 256 — website

Premium beauty studio + online boutique for **The Makeup Plug 256**, Kooki Towers, Kampala.
Built with **Next.js 16, TypeScript, Tailwind CSS 4** and **Firebase** (Firestore, Auth, Storage). Server routes on **Vercel** handle prices, stock and payments.

## What's inside

| Area | Where |
| --- | --- |
| Animated homepage (hero, categories, services, new arrivals, training promo, portfolio, reviews, socials, newsletter) | `components/home.tsx` |
| Makeup services + online booking (date strip, live time slots, mobile-service address field) | `components/pages/services.tsx`, `service-detail.tsx`, `components/business.tsx` |
| Full Makeup Course (UGX 800,000), curriculum, enrolment form | `components/pages/lessons.tsx` |
| Shop / Handbags / Cosmetics with search, category, price filter, sort, new arrivals, best sellers | `components/pages/shop.tsx` |
| Product page (photos, colours/shades, stock, Add to bag, Buy now, WhatsApp enquiry, related, Product JSON-LD) | `components/pages/product.tsx` |
| Cart drawer, cart page, checkout (delivery/collection, MTN MoMo, Airtel Money, Visa/Mastercard, pay on delivery), order references, tracking | `components/chrome.tsx`, `pages/cart.tsx`, `checkout.tsx`, `track.tsx` |
| Gallery with category filters + full-screen lightbox (keyboard + swipe) | `components/pages/gallery.tsx` |
| Admin dashboard | `/admin` → `components/pages/admin.tsx`, `components/admin/*` |
| Data layer (Firestore / preview mode) | `lib/db.ts`, `lib/firebase.ts` |
| Server rules for bookings, orders, stock, payment verification (Flutterwave) | `lib/server/*`, `app/api/*/route.api.ts` |
| Security rules | `firestore.rules`, `storage.rules` |

WhatsApp (0706547110) is wired in everywhere with pre-filled messages: floating button with menu, product enquiries (name + price + colour), service enquiries, course enquiries, booking confirmations, order assistance, and admin "message the customer" buttons.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

With no Firebase settings the site runs in **preview mode**: everything works, but data is saved in the browser.
Admin login in preview mode: `admin@demo.local` / `plug256`.

## Go live (about 30 minutes)

1. **Firebase** (console.firebase.google.com) → create a project, then:
   - *Build → Authentication → Sign-in method*: enable **Google** and **Email/Password**. Add your domain under *Settings → Authorized domains*.
   - *Build → Firestore Database*: create the database (production mode).
   - Upgrade to the **Blaze** plan (needed for Storage), then *Build → Storage*: get started.
   - Deploy the security rules: `npx firebase-tools deploy --only firestore:rules,storage --project <project-id>`
   - *Project settings → General → Your apps*: add a **Web app** and copy its config into the `NEXT_PUBLIC_FIREBASE_*` variables.
   - *Project settings → Service accounts → Generate new private key*: paste the whole JSON into `FIREBASE_SERVICE_ACCOUNT` (Netlify or Vercel env vars, never in the code). The key must come from the makeup-plug-256 project, and the site must be redeployed after changing it.
2. **Payments** → open a [Flutterwave](https://flutterwave.com/ug) business account (MTN MoMo, Airtel Money, Visa, Mastercard in UGX).
   Set `NEXT_PUBLIC_FLW_PUBLIC_KEY`, `FLW_SECRET_KEY` and `FLW_SECRET_HASH` (any long random text) in Vercel.
   In Flutterwave → Settings → Webhooks: URL `https://<your-domain>/api/flutterwave-webhook`, secret hash = `FLW_SECRET_HASH`.
3. **Vercel** → import the GitHub repo and add all variables from `.env.example`.
4. **Owner account** → sign in on `/admin` once (Google or email). Then in Firebase → Firestore → `users` → your user → add the field `role` = `admin`.
   Refresh `/admin` and click **Load starter content** to load the services, course, handbags, gallery and opening hours.
5. In the admin dashboard: set real stock per colour (Products), add cosmetics photos, business hours, time slots, delivery fee, and course duration/certification once confirmed.

Customers must sign in with Google before booking, enrolling or checking out; their name, email and phone are then filled in for them. In preview mode Google sign-in is simulated.

## Bookkeeping

Admin → **Bookkeeping** shows money in, money out and profit for any month. Verified payments are counted as income automatically;
record rent, stock, transport, salaries and other expenses (or cash income) by hand. Export to CSV for your accountant.

## Security notes

- Firestore and Storage security rules: only admins (`users/{uid}.role == "admin"`, settable only in the Firebase console) can read customer data or edit content; nobody can give themselves the admin role.
- Customers never write prices: bookings, enrolments and orders go through the server routes (`/api/*`), which read prices from the database, check stock and slot availability inside a transaction, and validate Ugandan phone numbers.
- An order/booking is **never marked paid by the browser**. Online payments are verified server-side against Flutterwave (amount, currency UGX, reference); manual MoMo/cash payments need a transaction ID entered by the admin.
- Order tracking requires the order reference **and** the phone number used.
- Admin image uploads go to a public `media` bucket that only admins can write to; images are resized to WebP in the browser first.

## Content rules followed

- Official prices: Simple Glam 50,000 · Extra Glam 70,000 · Desired Location 120,000 (no automatic transport charge) · Photoshoot 100,000 · Full Makeup Course 800,000 (individual only, no group training).
- Course duration, certification and schedules are blank until the owner fills them in.
- No testimonials were invented: the reviews section shows only real, admin-approved reviews.
- No AI product photos: shop items show an elegant "photo coming soon" card until real photos are uploaded. The 8 sample products exist only in preview mode.

## SEO

Per-page titles/descriptions, Open Graph previews, `BeautySalon` + `Service` + `Product` structured data, `sitemap.xml` (includes live products), `robots.txt`, Google Analytics and Search Console hooks via env vars.
