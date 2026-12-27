# Kedarnath Tent Booking

Full-stack advance tent booking platform and admin dashboard built with **Next.js (App Router)** and **AWS Amplify Gen 3** (Hosting + Managed PostgreSQL + Built-in Auth).

## Project Features

- **Public Storefront (`/`)**
  - Clear rate (`₹1,299 / person / night`, editable in Admin Settings)
  - Honest trust positioning: no helicopter ticket / government registration sales, official Uttarakhand portal link, clear refund policy, sample visual notice until real 2027 photos are uploaded
  - **12 Popular Indian Languages Toggle** (Hindi, Hinglish, English, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia)
  - Live night-by-night availability from PostgreSQL (`get_night_availability` RPC) with dynamic scarcity pill
  - Sticky mobile Call & WhatsApp buttons
  - **Full booking payment upfront** (configurable % in Admin Settings) with **2-step confirmation** (vendor confirmation required before tent owner details are shared)
  - **Pluggable Payment Flow**: automatically uses **Razorpay** when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set, otherwise falls back to **UPI QR + UTR verification**
- **No-Login Booking Tracker (`/track`)**
  - Lookup using Booking ID + registered 10-digit mobile number
  - Reveals tent owner name, phone & camp location **only after** booking is confirmed
- **Admin Dashboard (`/admin`)**
  - Protected by AWS Amplify Gen 3 Auth + `public.admins` allowlist
  - Bookings management (verify payment, assign tent owner, confirm, reschedule with live capacity re-check, cancel with **actual room cost deduction & refund calculator**)
  - 1-click pre-filled WhatsApp (`wa.me`) links for pilgrim request received, tent owner allocation check, confirmed details, and refund updates
  - Date-by-date inventory matrix
  - Tent owner CRUD + date-wise unavailability/reduced-capacity overrides
  - Weekly vendor payout ledger & monthly revenue/margin reports
  - Editable site settings (rates, upfront %, UPI details, payment mode, support phone/WhatsApp, season dates, inclusions, refund policy text)

## Local Development (Docker + Amplify Gen 3 Local Stack)

```bash
# Start Postgres, Auth, Gateway, Mailpit, apply migrations, and start Next.js dev server
aws amplifygen3 local run
```

Seed two **sample** partner camps (optional, for local testing only):

```bash
node scripts/seed-demo.mjs
```

Create a local Admin user for `/admin`:

```bash
aws amplifygen3 local backend user create --email admin@kedarnathtentbooking.com --password "YourStrongPassword123"
# Copy the returned user Id, then allowlist it in public.admins:
aws amplifygen3 local db query "insert into public.admins (user_id, email) values ('<USER_ID>', 'admin@kedarnathtentbooking.com')"
```

Lint database RLS & security:

```bash
aws amplifygen3 local db lint --level error
```

## Deploy to AWS Amplify Gen 3

1. Sign in to AWS CLI (in your terminal):
   ```bash
   aws login
   aws sts get-caller-identity
   ```
2. Create the Amplify cloud app (first time only):
   ```bash
   aws amplifygen3 create --name kedarnath-tent-booking
   ```
3. Deploy to **preview** (creates backend Postgres + Auth and applies `migrations/`):
   ```bash
   aws amplifygen3 deploy
   ```
4. *(Optional — switch from UPI QR fallback to live Razorpay)*:
   ```bash
   printf %s "$RAZORPAY_KEY_ID" | aws amplifygen3 var set RAZORPAY_KEY_ID --secret --env preview
   printf %s "$RAZORPAY_KEY_SECRET" | aws amplifygen3 var set RAZORPAY_KEY_SECRET --secret --env preview
   ```
5. Create your Admin user on the cloud environment and insert their ID into `public.admins`.
6. When ready and verified on `preview`, deploy to `production`:
   ```bash
   aws amplifygen3 deploy --env production
   ```
7. In February 2027, attach `kedarnathtentbooking.com`:
   ```bash
   aws amplifygen3 domain add kedarnathtentbooking.com --env production
   ```

## Important Open Items Before Launch

- Replace sample camps (`is_sample = true`) with confirmed real tent owners & real 2027 camp photos.
- Update `support_phone`, `support_whatsapp`, `upi_id`, and exact `refund_policy_summary` wording in `/admin` Settings.
- Confirm exact self-cancellation refund tiers and actual-room-cost adjustment wording before opening bookings in March 2027.
