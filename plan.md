# Lux-Wash Abuja: Laundry Subscription App Plan

Status: **All sections written. Next: connect Firebase, test end to end, deploy (see README.md).**
Working in sections. Each section is built, tested and approved before the next one starts.

---

## 1. What we are building

A web app for **Lux-Wash Abuja** (Durumi New Site, Abuja), a laundry business that sells monthly laundry subscriptions.

Users:

| User | What they do |
|------|--------------|
| **Visitor** | Sees the landing page and plans, and signs up. |
| **Customer** | Registers, starts a plan, sees their clothes (tag codes and status), requests pickups, sees payment info. |
| **Admin** | Full control: records collected clothes, updates item status, manages customers, plans and subscriptions, staff accounts. |
| **Accountant** | Records and confirms payments, views payment reports. Does not change clothes status. |

Language: English only.

### Core idea: "See your clothes"
Every garment collected gets a **record**: a tag code (e.g. `LW-000123`), a type (shirt, trousers, bedsheet...), the customer, and a **status timeline**:

`Received → Washing → Drying/Ironing → Ready → Out for delivery → Delivered`

Customers see each item and where it is in that timeline. Items have no routine photos; photos are used only in problem reports and chat (Sections 13 and 14).

---

## 2. Plans (from the customer's poster)

| Plan | Price / month | Items / week |
|------|---------------|--------------|
| Basic | ₦20,000 | 15–20 |
| Standard (most popular) | ₦45,000 | 20–40 |
| Premium | ₦100,000 | 40–100 |

Business details on the site: Durumi New Site, after God's International Church, Abuja. WhatsApp/Call 0701 407 3457. Email luxwashcode@gmail.com. Bank: Lux-wash Abuja - Enterprise, account 6808359660, Moniepoint MFB.

---

## 3. Technology (decided)

| Part | Choice | Notes |
|------|--------|-------|
| Frontend + backend | **Next.js** (React, TypeScript) | Pages and server logic in one project. |
| Database | **Firebase Firestore** | Document database. No joins, so some data is copied or looked up in code (see section 4). |
| Login and roles | **Firebase Authentication** (email + password) | Roles (`admin`, `accountant`, `customer`) stored in a Firestore `users` document and enforced by security rules. |
| Security | **Firestore security rules** + server-side checks in Next.js | Customers read only their own data. Only admin/accountant can write business records. |
| Images | **Cloudinary** | Profile photos, problem reports, chat and promotion images. The server signs every upload and chooses the folder (Section 12). |
| Styling | **Tailwind CSS** | Blue and green to match the poster. |
| Hosting | **Vercel** (app) + Firebase (data, auth) | Free tiers to start. Domain added later. |
| Email | Firebase Auth emails for password reset; **Gmail SMTP (Nodemailer)** for status and payment emails. | Can move to Resend or SendGrid later by changing the `SMTP_*` settings. |
| WhatsApp | "Send on WhatsApp" link button (opens WhatsApp with a prepared message) | No WhatsApp API for version 1. |
| Payments | Manual bank transfer, confirmed by accountant. **Paystack later.** | |

---

## 4. Data model (Firestore collections, first draft)

- **users** (doc id = Firebase Auth uid): name, phone, email, role (`customer` | `admin` | `accountant`), address, created_at
- **plans**: name (Basic/Standard/Premium), price, min_items, max_items, active
- **subscriptions**: customer_id, plan_id, plan_name (copied), price (copied), start_date, end_date, status (`pending` | `active` | `paused` | `ended`), week_start, items_this_week
- **pickups**: customer_id, subscription_id, requested_date, status (`requested` | `collected` | `delivered`), address
- **items**: tag_code, customer_id, subscription_id, pickup_id, type, current_status, created_at, updated_at
- **item_history**: item_id, status, note, changed_by, changed_at (subcollection of items or top-level)
- **payments**: customer_id, subscription_id, amount, method (`transfer` | `cash` | `card`), reference, status (`pending` | `confirmed`), confirmed_by, paid_at

Firestore has no joins, so customer name and plan name are copied into records where needed. Changes to a name must update the copies (handled in code).

### Added since the first draft

New collections:

- **issues** (problem reports): customer_id, customer_name, item_id, tag_code, item_type, category, description, photos (up to 3), status (`open` | `resolved`), created_by_name, created_at, updated_at. Subcollection **messages**.
- **support** (doc id = customer uid): customer_id, customer_name, needs_reply, last_text, updated_at. Subcollection **messages**.
- **messages** (in both of the above): text, image, by_uid, by_name, by_role, at
- **avatars** (doc id = user uid): image, updated_at
- **promotions**: headline, description, image, button_label, button_link, start_date, end_date, status (`draft` | `published`), show_on_referrals, show_on_plan, first_published_at, created_at, updated_at
- **referral_accounts** (doc id = customer uid): code, free_balance, free_earned, free_used
- **referral_codes** (doc id = the code): uid
- **referrals** (doc id = the new customer's uid): referrer_id, referrer_name, referred_id, referred_name, code, status (`pending` | `rewarded`), created_at, rewarded_at
- **counters**: the next item tag number

New or changed fields:

- **users**: location (lat, lng), disabled
- **pickups**: location, note, customer_phone, item_count, free_count, collected_at. Statuses are `requested` | `collected` | `cancelled`; delivery is tracked on each item, not on the pickup.
- **payments**: kind (`new` | `renewal`), reject_reason, and the extra status `rejected`
- **items/history** (subcollection of items): from_status, changed_by_name

Promotions, referral codes and referrals are reached only through the server API. Customers and staff can read a referral account, but only the server can add free clothes to it.

---

## 5. Build sections (in order)

Each section ends with: working in the browser, checked by you, then we move on.

### Section 0: Project setup
- Create the Next.js (TypeScript) project in this folder, install Tailwind, connect Firebase.
- Deploy an empty page to Vercel so hosting is confirmed.

### Section 1: Landing page
- Home page from the poster: headline "Fresh. Folded. Delivered.", the three plans, business contact and bank details, "Sign up" and "Log in" buttons.
- No login needed.

### Section 2: Accounts and roles
- Customer sign-up and login (email + password), password reset.
- Admin and accountant accounts created by the admin (not public sign-up).
- Route protection and Firestore security rules: customers see only their own data.

### Section 3: Plans and subscriptions
- Customer picks a plan and starts a new subscription (status `pending` until payment is confirmed).
- **If a customer's items go over their weekly limit, the app asks them to start a new plan** (a prompt to upgrade or choose a higher plan). The extra items are not blocked from being logged, but the prompt is shown on the customer's page and to admin.
- Admin can pause, end or change a customer's plan.
- Plans are managed by admin (prices and limits can be edited).

### Section 4: Admin: intake and item logging
- Admin finds a customer, records a pickup, and adds each item (type, quantity).
- System generates a unique tag code per item.
- Admin updates item status. Every change is saved to history.
- Shows a "start a new plan" prompt when a customer is over their weekly limit.

### Section 5: Customer "My clothes" page
- List of all items with tag code and current status.
- Click an item to see its full timeline.
- Filter by status (e.g. "Ready").
- Current subscription summary: plan, items used this week, end date.

### Section 6: Pickups and deliveries
- Customer requests a pickup date.
- Admin sees today's and this week's pickups and deliveries.

### Section 7: Payments
- Customer sees amount due, bank details, and the WhatsApp button to send proof.
- Customer enters a transfer reference.
- Accountant confirms the payment; subscription becomes `active`.
- Payment history per customer. Structure ready for Paystack later.

### Section 8: Notifications
- Email on status changes (e.g. "Your clothes are ready") and on payment confirmation.
- "Send on WhatsApp" link button on the customer page and in admin for quick messages.
- Email provider chosen at this section.

### Section 9: Reports
- Accountant: payments received by day/week/month, outstanding payments.
- Admin: active subscriptions, items processed per week, customers near or over their limit.

### Section 10: Polish and launch
- Mobile check, error messages, backups/exports, staff training notes, final review with the customer.
- Domain purchase and connection (later, when the customer buys one).

## 5b. Added features (built after the original plan)

These were not in the original plan. They are recorded here from the code.

### Section 11: Installable app (PWA)
- The site can be added to a phone or computer like an app, with its own icon and full-screen view.
- "Install app" button in the customer and staff headers. iPhone and iPad users get step-by-step Home Screen instructions.
- The service worker does not cache anything, so the app needs an internet connection and always shows live data.

### Section 12: Profile page and photo uploads
- `/account` for customers and staff: profile photo, personal details, change password, log out.
- Photos upload straight to Cloudinary with a server-issued signature. JPG, PNG, WebP or HEIC, up to 8 MB.

### Section 13: Problem reports
- Admin raises a report on a customer's item: a category (stain, damage, shrinkage, missing item...), a description and up to three photos.
- The customer sees it on `/reports` and can reply, with a photo if needed, while the report is open.
- Staff can mark a report resolved or reopen it.

### Section 14: Support chat
- One live chat per customer, on `/reports`, with text and photos.
- The admin's Support chat tab lists conversations waiting for a reply first.

### Section 15: Promotions
- Admin creates offers with a headline, description, optional image, button, and start and end dates. They can be saved as drafts, published, unpublished, edited or deleted.
- Offers show only between their dates (Nigerian time). Public pages: `/promotions` and `/promotions/[id]`, with a share button.
- Customers also see them as a slider on the dashboard and a closable bar on the other customer pages.
- Admin can show an offer's image on the My plan card, the Refer & earn card, or both.
- Not built yet: emailing customers when an offer is published. The place for it is marked in `src/lib/promotions-server.ts`.

### Section 16: Referrals and free clothes
- Each customer gets a referral code and link on `/referrals`, with copy, share and WhatsApp buttons.
- New customers enter a code at sign-up, or arrive with it filled in from the link. A code must be used within 24 hours of joining and before any payment.
- The referrer earns **3 free clothes** when the friend's first payment is confirmed.
- Free clothes are used automatically when logged items go over the weekly limit. They do not count towards the limit and do not expire.
- The page shows free clothes left, earned and used, and the friends referred (first name and initial only).

### Section 17: Pickup location
- Customers can save their current location at sign-up, on their profile or when requesting a pickup. It is optional and sits beside the typed address.
- Admin gets an "Open in Maps" link on pickups and deliveries. It is a plain Google Maps link, so no API key is needed.

### Section 18: Customer dashboard and detail pages
- The dashboard shows the most useful next step (choose a plan, pay, book a pickup...) and summary tiles that open detail pages.
- `/plan`: current plan, billing period, change plan, payment history and plan history.
- `/usage`: this week's allowance, a six-week chart and items by type.
- `/progress`: items grouped by stage.
- `/pickups`: book or cancel a pickup, and past pickups.
- `/clothes`: all items, with search, filters and "Load older items".
- Header dots for live offers and chat activity, and a count of open problem reports.

### Section 19: Admin workspace
- Overview tab with a live to-do list and upcoming renewals, and count badges on the tabs that need attention.
- Items tab: view by bag or as a list, find an item by scanning or typing its tag, move one item, several or a whole bag, and add a note.
- **Undo** for 7 seconds after a status change. Customer emails wait until then, so an undone change sends no email. Moving an item backwards asks for confirmation.
- Users tab: create any type of account, change roles, disable or enable accounts, and create password reset links.
- Payments: reject with a reason, record cash or transfer payments directly, and 30-day renewals (due from 7 days before the end date).
- Reports: CSV export of confirmed payments.

### Section 20: Performance and security
- Customer pages load only the items they need, and totals are counted by the server, to keep Firestore reads low.
- Security headers on every page, and private pages (`/admin`, `/dashboard`) kept out of search engines.
- Payments can be confirmed only through the server.

---

## 6. Open items (not blocking Section 0)

- Email provider: built with Gmail SMTP.
- Clothing types: built with a standard list of 16 types, set in `src/lib/items.ts`.
- Weekly limit reset: built as every 7 days from the day the plan was activated.
- Still open: emailing customers when a promotion is published (Section 15).

---

## 7. Out of scope for now

- Routine photos of every item (photos are only used in problem reports and chat).
- Customer-facing sign-up without admin approval for staff roles.
- Online card payments (Paystack later).
- Automatic billing or recurring charges.
- Driver or route optimisation.
- Multiple branches.
- App store mobile app (the website works on phones and can be installed, see Section 11).
- Pickup area rules (no restriction).

---

## 8. Progress log

- [x] Section 0: Project setup (Next.js + Tailwind done; Firebase and Vercel still to connect)
- [x] Section 1: Landing page (built, awaiting your review)
- [~] Section 2: Accounts and roles (code written; needs Firebase keys to test)
- [~] Section 3: Plans and subscriptions (code written; needs Firebase to test)
- [~] Section 4: Admin intake and item logging (code written; needs Firebase to test)
- [~] Section 5: Customer "My clothes" page (code written; needs Firebase to test)
- [~] Section 6: Pickups and deliveries (code written; needs Firebase to test)
- [~] Section 7: Payments (code written; needs Firebase to test)
- [~] Section 8: Notifications (code written; needs Firebase + Gmail app password to test)
- [~] Section 9: Reports (code written; needs Firebase to test)
- [~] Section 10: Polish and launch (guides, error pages, headers done; live testing and deploy need Firebase)
- [~] Section 11: Installable app (built 23-24 Dec 2026)
- [~] Section 12: Profile page and photo uploads (built 22-23 Dec 2026)
- [~] Section 13: Problem reports (built 23 Dec 2026; photo replies added 24 Dec)
- [~] Section 14: Support chat (built 23 Dec 2026; photos added 24 Dec)
- [~] Section 15: Promotions (built 24-25 Dec 2026; email to customers not built)
- [~] Section 16: Referrals and free clothes (built 24 Dec 2026)
- [~] Section 17: Pickup location (built 24 Dec 2026)
- [~] Section 18: Customer dashboard and detail pages (built 22-25 Dec 2026)
- [~] Section 19: Admin workspace (built 22-23 Dec 2026)
- [~] Section 20: Performance and security (Firestore reads reduced 25 Dec 2026)

Sections 11 to 20 are marked `[~]` because the code is written but no test result is recorded here. Change to `[x]` once checked.
