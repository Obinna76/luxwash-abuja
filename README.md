# Lux-Wash Abuja

Laundry subscription web app: landing page, customer accounts, plans, item tracking by tag code, pickups and deliveries, payments by bank transfer, email notifications, and reports.

Stack: Next.js (App Router, TypeScript) · Firebase (Auth + Firestore) · Tailwind CSS · Nodemailer (Gmail SMTP) · Vercel.

See [plan.md](plan.md) for the build plan and progress, and [STAFF_GUIDE.md](STAFF_GUIDE.md) for how staff use the app day to day.

## 1. Run it locally

```bash
npm install
cp .env.example .env.local     # then fill in the values (see below)
npm run dev                    # http://localhost:3000
```

The site works without keys (landing page only). Login, dashboards and emails need the settings below.

## 2. Firebase setup (once)

1. [Firebase Console](https://console.firebase.google.com) > **Add project**.
2. **Build > Authentication > Get started > Email/Password > Enable.**
3. **Build > Firestore Database > Create database** (production mode, region close to Nigeria, e.g. `europe-west1`).
4. **Project settings > General > Your apps > Web (`</>`)**: register an app and copy the config into the `NEXT_PUBLIC_FIREBASE_*` values in `.env.local`.
5. **Project settings > Service accounts > Generate new private key.** From the downloaded JSON, copy `project_id`, `client_email` and `private_key` into the `FIREBASE_ADMIN_*` values. **Never commit or share this file.**
6. **Firestore > Rules:** paste the contents of [firestore.rules](firestore.rules) and **Publish**. Republish whenever that file changes.

### Create the first admin

```bash
node --env-file=.env.local scripts/create-admin.mjs "Your Name" you@email.com "StrongPassword"
```

Log in at `/login`, open the **Plans** tab and click **Load default plans**. Create the accountant under the **Staff** tab.

## 3. Email (Gmail)

1. On `luxwashcode@gmail.com`, turn on **2-Step Verification**.
2. Google Account > Security > **App passwords** > create one.
3. Put the 16-character password in `SMTP_PASS` (no spaces).

Emails are best-effort: if email is not configured, everything else still works. With your own domain later, switch `SMTP_*` to a provider such as Resend or SendGrid.

## 4. Deploy to Vercel

1. Push the project to GitHub (private repo). `.env.local` is already git-ignored.
2. [Vercel](https://vercel.com) > **Add New > Project** > import the repo.
3. **Settings > Environment Variables:** add every variable from `.env.example`.
   - For `FIREBASE_ADMIN_PRIVATE_KEY`, paste the key with its `\n` characters, wrapped in double quotes.
   - Set `NEXT_PUBLIC_SITE_URL` to your live address.
4. Deploy. Then in Firebase **Authentication > Settings > Authorized domains**, add your Vercel domain (and your own domain once you buy one).
5. When you buy a domain: add it in Vercel **Settings > Domains**, add it to Firebase authorized domains, and update `NEXT_PUBLIC_SITE_URL`.

## 5. Launch checklist

- [ ] Firestore rules published (latest [firestore.rules](firestore.rules))
- [ ] First admin created; default plans loaded; accountant account created
- [ ] Test as a customer: sign up > choose plan > "I have paid" > (admin/accountant) confirm > plan active
- [ ] Test intake: log items > customer sees them in **My clothes** > update statuses > email received
- [ ] Test pickup request and delivery flow
- [ ] Test on a real phone (customer pages and admin pages)
- [ ] Test password reset email
- [ ] All Vercel environment variables set; Firebase authorized domains include the live domain
- [ ] Staff trained with [STAFF_GUIDE.md](STAFF_GUIDE.md)

## 6. Backups and data

- Reports > **Export CSV** downloads confirmed payments for the books. Do this monthly.
- Firestore scheduled backups need the paid Blaze plan; consider enabling them once real customers are using the app.
- Customers' data is only readable by themselves and staff, enforced by `firestore.rules`.

## 7. Known limits (version 1)

- Payments are confirmed by a person; there is no automatic bank matching. Paystack can be added later.
- Reports cover the last 6 months of payments and 8 weeks of items.
- The weekly allowance resets every 7 days from the day a plan was activated.
- Gmail sends about 500 emails a day.
