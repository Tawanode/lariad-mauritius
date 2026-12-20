# L'Escale Vanille Tahiti — Property Owner Guide / Guide Propriétaire

Welcome to the management guide for **L'Escale Vanille**. This document explains what you manage in your **Website Admin Portal** versus what stays in **Smoobu**.

---

## 1. Two Systems, One Clear Split / Deux systèmes, un rôle clair

| Task | Where You Do It |
|---|---|
| Edit website text, headlines, photos, and pages | **Website Admin** (`/admin/pages`, `/admin/media`) |
| Add a new property, room type, or physical apartment | **Website Admin** (`/admin/properties`, `/admin/rooms`, `/admin/units`) |
| Manage amenities, gallery, experiences, reviews, FAQs | **Website Admin** (`/admin/amenities`, `/admin/gallery`, etc.) |
| View reservations, guest details, and monthly calendar | **Website Admin** (`/admin/reservations`, `/admin/calendar`) |
| Add private internal staff notes (e.g., airport shuttle ETA) | **Website Admin** (`/admin/reservations/[id]`) |
| Manage live room availability, nightly prices, and minimum stays | **Smoobu** (source of truth) |
| Accept, modify, cancel, or refund reservations | **Smoobu** (or Booking.com via Smoobu) |
| Connect or configure Booking.com / Airbnb channels | **Smoobu** |
| Block dates for maintenance or personal stays | **Smoobu** (automatically mirrored to your calendar) |

---

## 2. Managing Your Website Content / Gérer votre site web

1. Sign in at `/admin/login` with your invited email and password.
2. Open **Website Pages** to edit Home, Rooms, Experiences, Gallery, About, Contact, or create new pages.
3. Click any section to update headings, descriptions, button links, or pick images from the **Media Library**.
4. **Drafts are private:** Changes are only visible to website visitors after you click **Publish**.
5. Made a mistake? Open **Revisions** on any page to restore an earlier version back into Draft and preview it before publishing.
6. Changes go live immediately — no developer or redeployment needed.

---

## 3. Adding Properties, Rooms & Units / Ajouter des hébergements

- **Property:** Represents a building/address (e.g., L'Escale Vanille). Each published property gets its own page at `/properties/<slug>`.
- **Accommodation (Room Category):** What guests browse on the website (e.g., *Studio Apartment*, *One-Bedroom Apartment*).
- **Bookable Unit:** Each real physical apartment (e.g., `S1`, `S2`, `A1`). If you have two identical studios, create one room category and two physical units.
- **Mapping to Smoobu:** In **Integrations → Accommodation Mapping**, connect each physical unit to its matching Smoobu apartment ID so bookings land on the right calendar row.

---

## 4. Viewing Reservations & Calendar / Réservations et calendrier

- **Reservations (`/admin/reservations`):** Search by guest name, booking reference, property, unit, channel (Booking.com, Direct Website, Manual), status, or dates. Use **Export CSV** to download your filtered list.
- **Calendar (`/admin/calendar`):** Switch between **Month** and **Week** view (times use `Pacific/Tahiti`). On a smartphone, the calendar automatically switches to a clean scrolling agenda list. Click any booking to open a quick summary or full details.
- **Colors:** Blue = Booking.com · Forest Green = Direct Website · Amber = Manual · Purple = Other Channel · Grey = Blocked Dates.
- **Internal Notes:** Staff notes saved on a reservation stay strictly private inside your admin portal and are never overwritten by Smoobu syncs.

---

## 5. Checking Sync Health / Vérifier la synchronisation

Open **Integrations → Sync & Webhooks**:
- **Import Progress:** Shows `Completed`, `In Progress` (resumes automatically for large histories), or `Partial Failure`.
- **Last Sync Succeeded:** Always check this timestamp if a booking looks out of date.
- **Pending / Failed Webhooks:** Click **Retry** on any failed notification, or click **Sync Now** to pull fresh updates immediately.
- **Pause / Resume Scheduled Sync:** Pauses automatic 30-minute background checks without touching your public website.

---

## 6. Direct Booking Status / Réservations en ligne

Until your Smoobu API credentials and official booking engine link are connected, the website's **Book Your Stay** page (`/booking`) runs safely in **Enquiry Only** mode (direct WhatsApp & contact form). No fake availability or unverified prices are ever shown.

---

## 7. Security Best Practices / Bonnes pratiques de sécurité

- Never share your administrator password or email it to others.
- Use **Users & Permissions** to invite staff with the lowest role they need:
  - *Property Manager:* Assigned properties, rooms, reservations, calendar, content.
  - *Content Editor:* Website text & photos only (cannot view guest contact details or Smoobu settings).
  - *Operations Viewer:* Read-only access to units, reservations, calendar, and enquiries.
- Deactivate former staff accounts immediately instead of sharing logins.
