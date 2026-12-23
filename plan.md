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

Customers see each item and where it is in that timeline. No photos.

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
| Images | **Cloudinary** | Not needed for version 1 (no photos). Kept available for logos or later photos. |
| Styling | **Tailwind CSS** | Blue and green to match the poster. |
| Hosting | **Vercel** (app) + Firebase (data, auth) | Free tiers to start. Domain added later. |
| Email | Firebase Auth emails for password reset; a transactional email service (e.g. Resend or SendGrid) for status updates. | Chosen when we reach Section 8. |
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

---

## 6. Open items (not blocking Section 0)

- Email provider for status emails (Section 8).
- Exact list of clothing types for the type dropdown (we can start with a standard list and edit it).
- Which day the weekly limit resets (suggested: each subscription's start-day-of-week). Confirm before Section 3.

---

## 7. Out of scope for now

- Photos of items.
- Customer-facing sign-up without admin approval for staff roles.
- Online card payments (Paystack later).
- Automatic billing or recurring charges.
- Driver or route optimisation.
- Multiple branches.
- Mobile app (the website works on phones).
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
