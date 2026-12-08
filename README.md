# The Makeup Plug 256 — website

Premium beauty studio + online boutique for **The Makeup Plug 256**, Kooki Towers, Kampala.
Built with **Next.js 16, TypeScript, Tailwind CSS 4** and **Supabase** (Postgres, Auth, Storage, Edge Functions). Hosting: **Vercel**.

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
| Database schema, RLS, booking/order/payment logic | `supabase/migrations/*.sql` |
| Payment verification (Flutterwave) | `supabase/functions/*` |

WhatsApp (0706547110) is wired in everywhere with pre-filled messages: floating button with menu, product enquiries (name + price + colour), service enquiries, course enquiries, booking confirmations, order assistance, and admin "message the customer" buttons.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

With no Supabase keys the site runs in **preview mode**: everything works, but data is saved in the browser.
Admin login in preview mode: `admin@demo.local` / `plug256`.

## Go live (about 30 minutes)

1. **Supabase** → create a project. In *SQL editor* run `supabase/migrations/0001_init.sql`, `0002_seed.sql`, then `0003_bookkeeping_google.sql`
   (or `supabase db push` with the CLI).
2. Create the owner account: sign up on the website at `/account`, then in SQL run
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR-EMAIL');`
3. **Payments** → open a [Flutterwave](https://flutterwave.com/ug) business account (supports MTN MoMo, Airtel Money, Visa, Mastercard in UGX).
   - Deploy functions: `supabase functions deploy verify-payment` and `supabase functions deploy flutterwave-webhook --no-verify-jwt`
   - Secrets: `supabase secrets set FLW_SECRET_KEY=... FLW_SECRET_HASH=<any long random string> SITE_ORIGIN=https://your-domain`
   - In Flutterwave → Settings → Webhooks: URL `https://<project>.supabase.co/functions/v1/flutterwave-webhook`, secret hash = `FLW_SECRET_HASH`.
4. **Vercel** → import the project, set the variables from `.env.example`
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_FLW_PUBLIC_KEY`, `NEXT_PUBLIC_SITE_URL`, optional `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`).
5. **Google sign-in (customers)** → in Google Cloud Console create an OAuth client (Web), add the redirect URI
   `https://<project>.supabase.co/auth/v1/callback`, then in Supabase → Authentication → Providers → Google paste the client ID and secret.
   In Supabase → Authentication → URL configuration add your site URL. Customers must sign in with Google before booking, enrolling or checking out;
   their name, email and phone are filled in for them after that. In preview mode Google sign-in is simulated.
6. In the admin dashboard: upload real handbag and cosmetics photos (Products), delete the sample listings, set business hours (Site content), time slots, delivery fee, and course duration/certification once confirmed.

## Bookkeeping

Admin → **Bookkeeping** shows money in, money out and profit for any month. Verified payments are counted as income automatically;
record rent, stock, transport, salaries and other expenses (or cash income) by hand. Export to CSV for your accountant.

## Security notes

- Row Level Security on every table; only admins (`profiles.role = 'admin'`) can read customer data or edit content.
- Customers never write prices: bookings, enrolments and orders go through Postgres functions that read prices from the database, check stock and slot availability, and validate Ugandan phone numbers.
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
