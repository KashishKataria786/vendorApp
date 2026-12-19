# CLAUDE.md: Nukkad, QR ordering for street vendors

Working name: **Nukkad** (नुक्कड़, "street corner"). The name lives in ONE constant per app (`client/src/config/brand.js`, `server/src/config/brand.js`). Never hardcode it anywhere else, so it can be renamed in one edit. Alternatives are in section 2.

---

## 0. How to work on this project (read first)

- Build in the phases of section 13, in order. Finish and verify one phase before starting the next.
- After each phase, start both dev servers, open the app in a real browser, walk through the flow, and fix what breaks. Check at 390x844 (phone) and 1280x800 (desktop). Take screenshots of the key screens and compare them with section 9.
- This is an MVP for 1 to 3 real street vendors. Do not add features outside section 3.
- Prefer simple, boring solutions. No dependencies beyond section 5 without a stated reason.
- Keep files small, names predictable, no dead code, no leftover TODO stubs, no `console.log` in committed code.
- Ask before changing scope (section 3), business rules (section 6) or the API contract (section 7).

---

## 1. Product

**What:** A web app (PWA, no install for customers) where a street vendor puts one QR code on their stall. Customers scan it, see the menu, build a cart, place an order, and get a token number. The vendor sees orders arrive live with a loud alert, moves them through statuses, and keeps a record and simple daily analytics.

**Users:**
- **Vendor:** chai stall, snack cart, juice or chaat seller. One budget Android phone, often one-handed, hands busy or wet, noisy street, bright sun, patchy mobile data. May prefer Hindi.
- **Customer:** walks up, scans, orders in under 30 seconds, waits nearby for the token to be called.

**Principles:**
1. The vendor's screen must work at a glance, in sunlight, with one thumb.
2. The customer page must load fast on weak data and need no login.
3. Fewer words, bigger numbers, clear icons. Every string exists in English and Hindi.
4. Never trust the client for prices, totals or tokens.

---

## 2. Brand

**Primary name: Nukkad.** Short, easy to say, rooted in how people talk about the corner where the stall stands.
- Customer-facing app: **Nukkad**
- Vendor-facing app: **Nukkad Partner** (same codebase, `/dashboard`)
- Tagline: "Scan, order, enjoy."

**Alternatives** (swap by editing `brand.js` only): **Thela** (ठेला, street cart), **Rehri**, **Gully Bites**, **Swaad Scan**, **Tokri**. Check domain and trademark availability before launch.

**Voice:** plain, warm, specific. Sentence case. Say what happens ("Place order", "Mark ready"), not what the system does. Errors say what went wrong and how to fix it, with no apology and no blame.

---

## 3. MVP scope

**In:**
1. Vendor register and login (phone + password, JWT)
2. Menu management with a sold-out toggle and an open/closed toggle
3. QR code for the vendor's public link, plus a printable poster
4. Customer menu, cart and place order (cash or UPI link), no customer login
5. Daily token numbers (#1, #2, ...) per vendor
6. Vendor live order board with sound alert and status buttons
7. Customer live tracking page
8. Order history by date, and a "Today" summary
9. English and Hindi UI
10. Installable PWA for the vendor

**Out (do not build):** payment gateway or automatic payment verification, Web Push, SMS or WhatsApp, image uploads, customer accounts, reviews, discovery or maps, multi-staff roles, delivery, coupons, admin panel, TypeScript migration.

---

## 4. Core flows

**Customer:** scan QR, open `/v/:slug`, add items, open cart, choose Cash or UPI, tap Place order, land on `/order/:publicId` with the token number and live status. Status changes appear without reloading. When the order is ready, the page changes state and the phone vibrates if allowed.

**Vendor:** log in, open `/dashboard`, tap once to enable alerts. A new order rings every 4 seconds until the vendor touches the screen. The vendor taps Start making, then Mark ready, then Handed over. Menu changes take two taps (sold-out toggle). End of day: open Today.

---

## 5. Tech stack and repo structure

**Server:** Node 20+, Express, Mongoose (MongoDB Atlas), Socket.io, zod, jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit, qrcode, nanoid, dotenv, morgan. Dev and test: nodemon, vitest, supertest, mongodb-memory-server.

**Client:** React, Vite, react-router-dom, @tanstack/react-query, zustand, socket.io-client, Tailwind CSS v3.4, lucide-react, vite-plugin-pwa, @fontsource/yatra-one, @fontsource/mukta. framer-motion is allowed only for the cart bar, sheets and stepper. No chart library: draw bars with divs. Plain JavaScript (ES modules), no TypeScript.

```
nukkad/
├─ CLAUDE.md
├─ package.json                 # scripts: dev, build, seed, test (use concurrently)
├─ README.md                    # setup + deploy notes (Render/Railway, Vercel/Netlify, Atlas)
├─ server/
│  ├─ package.json, .env.example
│  └─ src/
│     ├─ index.js               # http server + socket bootstrap
│     ├─ app.js                 # express app, middleware, route mounting
│     ├─ config/                # env.js, brand.js
│     ├─ models/                # Vendor, MenuItem, Order, Counter
│     ├─ routes/                # auth, vendor, menu, orders, public, stats
│     ├─ middleware/            # auth, validate, rateLimit, error
│     ├─ services/              # tokenService, orderService, statsService
│     ├─ sockets/index.js
│     ├─ utils/                 # time.js (IST day key), slug.js
│     └─ scripts/seed.js
└─ client/
   ├─ package.json, vite.config.js, tailwind.config.js, index.html, .env.example
   └─ src/
      ├─ main.jsx, App.jsx
      ├─ config/brand.js
      ├─ styles/                # tokens.css, index.css
      ├─ i18n/                  # en.json, hi.json, index.js (tiny t() helper)
      ├─ lib/                   # api.js, socket.js, money.js, time.js, sound.js, wakeLock.js, upi.js
      ├─ store/                 # cartStore.js, authStore.js, prefsStore.js
      ├─ components/ui/         # Button, Chip, Badge, Sheet, Stepper, Switch, Skeleton, EmptyState, Toast
      ├─ components/            # TokenTicket, MenuItemRow, CartBar, OrderCard, StatTile, ShutterHeader
      └─ pages/
         ├─ customer/           # MenuPage, TrackOrderPage
         └─ vendor/             # Login, Register, OrdersBoard, MenuManager, TodayStats, History, QrPoster
```

Route-split with `React.lazy`: customers must never download the vendor bundle.

---

## 6. Data model and business rules

Money is an **integer in rupees** (no paise in the MVP). Timestamps are UTC. `dayKey` is `YYYY-MM-DD` in **Asia/Kolkata** (`utils/time.js`).

**Vendor:** `stallName` (2 to 40), `ownerName`, `phone` (unique, `/^[6-9]\d{9}$/`), `passwordHash`, `slug` (unique, `slugify(stallName) + '-' + nanoid(4)` lowercase), `upiId` (optional, `/^[\w.\-]{2,}@[a-zA-Z]{2,}$/`), `isOpen` (default true), `language` (`en` | `hi`, default `hi`), `createdAt`.

**MenuItem:** `vendorId`, `name` (1 to 40), `price` (int 1 to 9999), `category` (default "Menu", max 20), `emoji` (default "🍽️"), `isAvailable` (default true), `sortOrder`, `createdAt`. Index `{vendorId, sortOrder}`. Emoji is the item picture: no image uploads keeps the page tiny.

**Counter:** `vendorId`, `dayKey`, `seq`. Unique index `{vendorId, dayKey}`.

**Order:** `vendorId`, `publicId` (nanoid(10), unique), `dayKey`, `tokenNumber`, `items[]` (`menuItemId`, `name`, `price`, `qty`, `emoji`, all snapshotted), `total`, `customerName` (optional, max 30), `customerPhone` (optional, same regex), `note` (optional, max 140), `paymentMethod` (`cash` | `upi`), `paymentStatus` (`unpaid` | `paid`), `status` (`new` | `preparing` | `ready` | `done` | `cancelled`), `preparingAt`, `readyAt`, `doneAt`, `cancelledAt`, `createdAt`. Unique index `{vendorId, dayKey, tokenNumber}`; index `{vendorId, createdAt}`.

**Rules:**
1. The server computes `total` from database prices. Ignore any price sent by the client.
2. Token number: `Counter.findOneAndUpdate({vendorId, dayKey}, {$inc:{seq:1}}, {upsert:true, new:true})`. This must be atomic. Tokens start at 1 each IST day.
3. Allowed status transitions: `new -> preparing | cancelled`, `preparing -> ready | cancelled`, `ready -> done | cancelled`. `done` and `cancelled` are final. Anything else returns 409 `INVALID_TRANSITION`.
4. Setting `done` also sets `paymentStatus = paid`. The vendor can toggle paid/unpaid on an order card at any time.
5. A closed vendor cannot receive orders (409 `VENDOR_CLOSED`). Sold-out or unknown items are rejected (400 `ITEM_UNAVAILABLE`).
6. Limits per order: 1 to 20 qty per line, max 15 lines.
7. Deleting a menu item never changes past orders (they are snapshots).
8. Stats exclude cancelled orders.

---

## 7. API contract

Errors: `{ "error": { "code": "STRING", "message": "Human readable" } }`. Auth: `Authorization: Bearer <jwt>` with payload `{ sub: vendorId }`, 7 day expiry. Validate every body, query and param with zod.

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/health` | no | `{ ok: true }` |
| POST | `/api/auth/register` | no | `{ stallName, ownerName, phone, password (min 6), language }` returns `{ token, vendor }` |
| POST | `/api/auth/login` | no | `{ phone, password }` returns `{ token, vendor }` |
| GET | `/api/vendor/me` | yes | current vendor |
| PATCH | `/api/vendor/me` | yes | `{ stallName?, upiId?, isOpen?, language? }` |
| GET | `/api/vendor/qr.png` | yes | PNG, 1024px, encodes `${CLIENT_URL}/v/${slug}` |
| GET | `/api/menu` | yes | all items, ordered |
| POST | `/api/menu` | yes | create item |
| PATCH | `/api/menu/:id` | yes | partial update, includes `isAvailable` |
| DELETE | `/api/menu/:id` | yes | |
| GET | `/api/orders?date=YYYY-MM-DD&status=` | yes | defaults to today (IST), newest first |
| PATCH | `/api/orders/:id/status` | yes | `{ status }`, enforces rule 3 |
| PATCH | `/api/orders/:id/payment` | yes | `{ paymentStatus }` |
| GET | `/api/stats/today` | yes | see below |
| GET | `/api/public/vendors/:slug` | no | `{ vendor: { stallName, slug, isOpen, upiId }, items: [...] }` (available and sold-out items, no vendor phone) |
| POST | `/api/public/vendors/:slug/orders` | no | `{ items:[{menuItemId, qty}], customerName?, customerPhone?, note?, paymentMethod }` returns `{ publicId, tokenNumber, total, status }` |
| GET | `/api/public/orders/:publicId` | no | limited fields: token, status, paymentMethod, paymentStatus, items, total, stallName, upiId. Never the customer phone |

**Stats response:**
```json
{
  "dayKey": "2026-12-18",
  "orderCount": 62,
  "revenue": 8430,
  "avgOrderValue": 136,
  "avgPrepMinutes": 4.2,
  "paymentSplit": { "cash": 5200, "upi": 3230 },
  "topItems": [{ "name": "Masala chai", "qty": 88, "revenue": 1320 }],
  "byHour": [{ "hour": 8, "orders": 9 }]
}
```
`avgPrepMinutes` = mean of `readyAt - createdAt`, or `null` if none. Use MongoDB aggregation pipelines in `statsService`.

**Socket.io events:**
- Vendor connects with `auth: { token }`, the server verifies it and joins room `vendor:{vendorId}`. Invalid token means disconnect.
- Server to vendor: `order:new` (full order), `order:updated` (full order).
- Customer emits `order:watch` with `{ publicId }`. The server acks `{ ok }` and joins room `order:{publicId}`.
- Server to customer: `order:status` with `{ publicId, status, paymentStatus, updatedAt }`.
- On every reconnect the client refetches its data (vendor orders, or the tracked order) in case events were missed. Show a clear "Live" / "Reconnecting" indicator.

**Rate limits:** auth 10 per 15 min per IP; order creation 8 per 10 min per IP and slug; everything else 300 per 15 min. JSON body limit 10 KB.

---

## 8. Design system

### Concept: hand-painted street signboard

The look comes from the world of the stall: the **blue rolling shutter** of a chai shop, **painted signboard yellow**, thick ink lettering, paper tokens and tickets. Flat colour, strong outlines, hard offset shadows, high contrast that survives sunlight. No soft grey shadows, no gradient washes, no cream-and-terracotta "food app" look.

**Spend the boldness in one place: the token ticket** (big number on a signboard-yellow ticket with notched sides). Everything around it stays quiet and flat.

### Palette (named tokens, defined once in `styles/tokens.css`)

```css
:root {
  --ink:          #16130E;  /* text, outlines, hard shadows */
  --shutter:      #1D3FBB;  /* primary: chai-stall shutter blue */
  --shutter-strong:#152F94; /* pressed, text on shutter-soft */
  --shutter-soft: #E3E9FB;  /* tinted fills, "preparing" */
  --signboard:    #FFC400;  /* accent: painted-sign yellow, "new", token ticket */
  --chalk:        #F2F4FA;  /* page background */
  --paper:        #FFFFFF;  /* cards, sheets */
  --line:         #D9DEEC;  /* 1px borders */
  --muted:        #5B6075;  /* secondary text */
  --pudina:       #0B7A4B;  /* success, "ready" */
  --pudina-soft:  #DDF5E8;
  --mirchi:       #C62828;  /* danger, cancelled */
  --mirchi-soft:  #FDE4E2;

  --hard:         3px 3px 0 var(--ink);   /* hard offset shadow */
  --hard-pressed: 1px 1px 0 var(--ink);
}

[data-theme="night"] {   /* optional "night stall" mode, toggle in vendor settings */
  --ink:#F5F6FB; --chalk:#0F1220; --paper:#171B2E; --line:#2A3050; --muted:#A5ABC4;
  --shutter:#8FA8FF; --shutter-strong:#C7D3FF; --shutter-soft:#1E2748;
  --signboard:#FFC400; --pudina:#4ADE9A; --pudina-soft:#12301F; --mirchi:#FF8A80; --mirchi-soft:#3A1A1A;
  --hard: 3px 3px 0 #000; --hard-pressed: 1px 1px 0 #000;
}
```

Contrast is checked for these pairs (keep them): white on `--shutter` (8.5:1), `--ink` on `--signboard` (11:1), `--signboard` on `--shutter` (5.3:1), `--muted` on `--chalk` (5.6:1), `--pudina` on `--pudina-soft` (4.7:1), `--mirchi` on `--mirchi-soft` (4.7:1). Never rely on colour alone: status always has an icon and text too.

**Status styling:**

| Status | Fill | Text | Extra |
|---|---|---|---|
| New | `--signboard` | `--ink` | pulsing ring until acknowledged |
| Preparing | `--shutter-soft` | `--shutter-strong` | |
| Ready | `--pudina-soft` | `--pudina` | |
| Done | `--line` | `--muted` | |
| Cancelled | `--mirchi-soft` | `--mirchi` | strikethrough on token |

### Typography

- **Display: Yatra One** (Latin and Devanagari, bold signboard character). Use for the wordmark, screen titles, stall name and token numbers. Single weight (400).
- **Body: Mukta** (Latin and Devanagari) at 400, 600, 700.
- Load through `@fontsource` (self-hosted, offline-friendly), only the Latin and Devanagari subsets and only the weights above. Fallback stack: `system-ui, sans-serif`.
- Token numbers: `font-variant-numeric: tabular-nums`. If Yatra One numerals look uneven at large sizes, use Mukta 700 for numerals only.
- Scale (phone): token 96/96, h1 30/36, h2 22/28, h3 18/24, body 16/24, small 14/20, caption 12/16. Body copy max line length 60 characters.
- Sentence case everywhere. No ALL-CAPS labels, no eyebrow text above headings.

### Shape, spacing, motion

- Spacing scale: 4, 8, 12, 16, 24, 32. Page padding 16.
- **Radius depends on role** (do not use one radius everywhere): pills and stepper 999px, buttons and inputs 10px, item rows and cards 14px, bottom sheets 22px on top corners, token ticket 16px with side notches.
- **Borders and shadows:** cards are flat with a 1px `--line` border. Hard shadow `--hard` only on primary buttons, the cart bar and the token ticket. Pressed buttons move 2px down-right and switch to `--hard-pressed`.
- **Tap targets:** minimum 48px, vendor action buttons 56px tall, full width on phones.
- **Focus:** `:focus-visible { outline: 3px solid var(--shutter); outline-offset: 2px }`, and `--signboard` on blue surfaces.
- **Motion answers actions only:** the cart bar rising on first add, sheets opening, the stepper bump on quantity change, a status change animating its stepper dot. The one allowed unprompted motion is the new-order pulse ring (1.6s loop) because it draws attention on purpose. No fade-and-slide entrances on lists, no hover animations on every card. Respect `prefers-reduced-motion`.

### Signature components

- **ShutterHeader:** flat `--shutter` band with a subtle rolling-shutter texture: `repeating-linear-gradient(180deg, rgba(255,255,255,.07) 0 2px, transparent 2px 10px)`. Stall name in Yatra One, `--signboard` colour. **Closed state:** the band turns grey (`#8A8FA3`), the texture gets denser, and the label reads "Closed right now". This is the "shutter down" metaphor, also used on the vendor's open/closed switch ("Open" with shutter up, "Closed" with shutter down).
- **TokenTicket:** `--signboard` background, 2px `--ink` outline, `--hard` shadow, notches cut into left and right edges with `radial-gradient` masks, a dashed ink divider, token number in Yatra One 96px centred. Stall name small at top. Final state "Ready to collect" gets a thicker outline and a single gentle scale pulse, not confetti.
- **Item picture:** emoji inside a 48px circle on `--shutter-soft`.
- **Stepper:** pill with minus, quantity, plus. The "Add" button becomes the stepper in place.
- **Order card (vendor):** token large at left, elapsed minutes at right (live timer), items as `2 x Masala chai`, payment badge (Cash / UPI, Paid / Unpaid), one big action button.

### Design rules (do not break)

- No cream-and-terracotta palette, no gradient washes, no soft grey drop shadows.
- No ALL-CAPS eyebrows, no tracked-out labels, no arrows (`→`) appended to buttons, no middle-dot joined meta strings. Put values in separate elements: item count on the left, total on the right.
- No numbered markers unless the content is a real sequence (the status stepper is one; use dots and icons, not numerals).
- Empty states are invitations with one action. Errors say what happened and how to fix it.
- Responsive from 360px up. Vendor board is tabs on phones, three columns from 768px.

---

## 9. Screens and UX specs

### Customer: `/v/:slug` menu

```
┌────────────────────────────────┐
│ ShutterHeader                  │
│ Sharma Ji Chai       [EN | हिं]│
│ Taking orders                  │
├────────────────────────────────┤
│ [Chai] [Snacks] [Cold drinks]  │  horizontal chips, sticky
│ ☕ Masala chai          ₹15 Add│
│ 🥟 Samosa (2 pc)    ₹30 [-1+]  │
│ 🍋 Nimbu soda        Sold out  │  muted, no Add
│                                │
│ ┌────────────────────────────┐ │
│ │ 2 items       ₹45  View cart│ │  CartBar, hard shadow, appears on first add
│ └────────────────────────────┘ │
└────────────────────────────────┘
```
- Skeleton rows while loading. If the vendor is closed: grey header, banner "Closed right now", adding disabled.
- If the customer has an active order for this stall (from `localStorage`), show a chip at top: "Your order #17: Being made" linking to tracking.
- Cart persists per slug (`nukkad.cart.<slug>`), cleared after a successful order. Opening the cart refetches the menu; items that became unavailable are dropped with a clear notice.

### Customer: cart sheet

Lines with steppers, optional name, optional note (140 chars), payment choice as two big radio cards (Pay at counter, Pay with UPI, UPI only if the vendor has a UPI ID), total, primary button "Place order" with the total in it. On failure: inline message, cart kept.

### Customer: `/order/:publicId` tracking

```
┌────────────────────────────────┐
│ Sharma Ji Chai                 │
│   ╭──────────────────────╮     │
│  (│   Your token         │)    │  TokenTicket (signboard yellow, notched)
│   │        17            │     │
│   ╰ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─╯     │
│ ●──────○──────○──────○         │  Received, Being made, Ready, Collected
│ 2 x Masala chai          ₹30   │
│ 1 x Samosa (2 pc)        ₹30   │
│ Total                    ₹60   │
│ [ Pay ₹60 with UPI ]           │  only for UPI orders still unpaid
└────────────────────────────────┘
```
- Live via socket, with a polling fallback every 8 seconds while disconnected.
- UPI button opens `upi://pay?pa=<upiId>&pn=<stallName>&am=<total>&cu=INR&tn=Token%20<n>`. Under it: "Show the payment screen to the vendor." The vendor marks it paid; the app does not verify payments.
- Ready state: heading "Ready to collect", `navigator.vibrate(200)` once, `aria-live="polite"` announcement.
- Reloading must restore the page from the URL alone.

### Vendor: `/login`, `/register`

Single column. Register: stall name, owner name, phone, password, language (two big buttons: English, हिन्दी). After register, go straight to the menu manager with the empty state.

### Vendor: `/dashboard` order board

```
┌ Sharma Ji Chai    Live   [Open ⏻]  [Sound on] ┐
├─ New (2) ───────┬─ Preparing (1) ─┬─ Ready (0) ┤
│ #18      2 min  │ #17       6 min │            │
│ 2 x Masala chai │ 1 x Samosa      │            │
│ ₹45  Cash       │ ₹30  UPI  Paid  │            │
│ [Start making]  │ [Mark ready]    │            │
└─────────────────┴─────────────────┴────────────┘
 Orders   Menu   Today   QR            (bottom tabs on phones)
```
- Top-of-board banner "Tap to turn on order alerts" until audio is unlocked (browsers block autoplay).
- **New order:** chime (WebAudio, no asset file) every 4 seconds until the vendor touches the screen or acts on the card, capped at 2 minutes, plus `navigator.vibrate`. Card gets the pulse ring. Tab title shows `(n) Nukkad`.
- Request the Screen Wake Lock while the board is open; re-acquire on visibility change.
- Action buttons: New shows **Start making**, Preparing shows **Mark ready**, Ready shows **Handed over**. Secondary text button **Cancel** asks for confirmation in a small sheet.
- Done and cancelled orders move off the board into a collapsed "Finished today" list.
- Connection indicator: green "Live", amber "Reconnecting". Refetch on reconnect.

### Vendor: `/dashboard/menu`

Items grouped by category. Each row: emoji, name, price, a switch for "Available" (instant, optimistic), tap row to edit in a bottom sheet (name, price, category, emoji, delete). Floating "Add item" button. Empty state: "Add your first item so customers can order." with the Add button and a "Quick add" row of common items (Masala chai, Samosa, Maggi, Nimbu soda) that fill the sheet.

### Vendor: `/dashboard/today`

Three tiles (Orders, Revenue, Average order), then top 5 items as horizontal bars, an hourly bar chart built with divs (peak hour highlighted in `--signboard`), cash vs UPI split bar, average prep time. A date picker below leads to `/dashboard/history?date=...`: list of that day's orders (token, time, items, total, status) with CSV export as a stretch goal.

### Vendor: `/dashboard/qr`

QR preview, "Download QR" (PNG from `/api/vendor/qr.png`), and "Print poster". The poster is a print-styled page (A5 and A4): stall name in Yatra One, the QR at least 8 cm, the tagline in English and Hindi, "Scan, order, enjoy." and the shutter-stripe texture. Use `@media print` and `window.print()`.

---

## 10. Language and copy

Tiny `t(key)` helper with `en.json` and `hi.json`. Language order: saved choice, then vendor language (customer pages read it from the public vendor response), then browser language (`hi*` means Hindi), then English. Toggle in the header: `EN | हिं`. Use the ₹ sign and Western digits in both languages.

| Key | English | हिन्दी |
|---|---|---|
| tagline | Scan, order, enjoy. | स्कैन करें, ऑर्डर करें, स्वाद लें |
| menu.add | Add | जोड़ें |
| menu.soldOut | Sold out | ख़त्म हो गया |
| shop.open | Taking orders | ऑर्डर ले रहे हैं |
| shop.closed | Closed right now | अभी बंद है |
| cart.view | View cart | कार्ट देखें |
| cart.place | Place order | ऑर्डर दें |
| cart.noteHint | Note for the vendor (optional) | दुकानदार के लिए नोट (वैकल्पिक) |
| pay.cash | Pay at counter | काउंटर पर दें |
| pay.upi | Pay with UPI | UPI से दें |
| order.token | Your token | आपका टोकन |
| status.new | Order received | ऑर्डर मिल गया |
| status.preparing | Being made | बन रहा है |
| status.ready | Ready to collect | तैयार है, ले लीजिए |
| status.done | Collected | ले लिया गया |
| status.cancelled | Cancelled | रद्द हुआ |
| vendor.start | Start making | बनाना शुरू करें |
| vendor.markReady | Mark ready | तैयार है |
| vendor.handedOver | Handed over | दे दिया |
| vendor.open | Open | खुला |
| vendor.closed | Closed | बंद |
| empty.menu | Add your first item so customers can order. | पहला आइटम जोड़ें ताकि ग्राहक ऑर्डर कर सकें। |
| empty.orders | No orders yet. Show your QR so customers can scan. | अभी कोई ऑर्डर नहीं। अपना QR दिखाइए। |
| err.network | Couldn't reach the server. Check your connection and try again. | सर्वर से जुड़ नहीं पाए। इंटरनेट जाँचें और फिर कोशिश करें। |
| err.closed | This stall is closed right now. Try again later. | यह दुकान अभी बंद है। थोड़ी देर बाद कोशिश करें। |
| err.unavailable | {name} just sold out. We removed it from your cart. | {name} अभी ख़त्म हो गया। इसे आपकी कार्ट से हटा दिया है। |

Keep the same word for the same action everywhere: the button "Place order" produces the message "Order placed".

---

## 11. Accessibility, performance, PWA

- WCAG AA contrast, visible focus, real `<button>` and `<label>` elements, `aria-live="polite"` for status changes, `aria-label` on icon-only buttons, no information by colour alone.
- Customer entry chunk at most 180 KB gzip JS. No raster images. Lighthouse mobile performance at least 90 on `/v/:slug` (throttled).
- PWA: `name` and `short_name` from `brand.js`, `theme_color #1D3FBB`, `background_color #F2F4FA`, `display: standalone`, `start_url: /dashboard`, icons 192, 512 and maskable (a yellow "N" on shutter blue, generate as SVG then PNG). Service worker caches the app shell and fonts; `GET /api/public/vendors/:slug` uses stale-while-revalidate so the menu opens on a weak connection. Never cache POSTs or order tracking.

---

## 12. Security and configuration

- Hash passwords with bcrypt (cost 10). Never log passwords, tokens or phone numbers.
- helmet, CORS limited to `CLIENT_URL`, zod validation, 10 KB body limit, rate limits from section 7. Treat every `note` and name as untrusted text (React escapes it; never use `dangerouslySetInnerHTML`).
- Every vendor query filters by `vendorId` from the JWT, never from the request body.
- JWT lives in `localStorage` for the MVP (known trade-off, document it in the README).
- QR links must contain only the slug. Order tracking URLs use the unguessable `publicId`.

**Env, server:** `PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`. **Env, client:** `VITE_API_URL`. Commit `.env.example` files only.

---

## 13. Build phases and acceptance criteria

**Phase 1: Foundation.** Repo and scripts, env handling, DB connection, models, auth endpoints, Tailwind with `tokens.css`, fonts, UI primitives, `t()` helper, seed script, login and register pages, protected routes.
*Done when:* register, login and logout work in the UI, the seed creates demo data, and a protected route redirects when logged out.

**Phase 2: Menu management.** Menu CRUD API and the menu manager screen with the availability switch and the open/closed toggle.
*Done when:* changes persist and are reflected in `GET /api/public/vendors/:slug`.

**Phase 3: Customer ordering.** Public vendor endpoint, menu page, cart store and sheet, order creation with the token service, validation and rate limit.
*Done when:* an order stores the correct server-computed total and token, tampered prices are ignored, closed vendors and sold-out items are rejected, and 20 parallel orders get tokens 1 to 20 with no duplicates.

**Phase 4: Live vendor board.** Socket server and client, order board, status transitions, sound alert, vibration, wake lock, connection indicator.
*Done when:* a new order appears within a second without refresh, the alert repeats until touched, invalid transitions are refused, and statuses update the customer page live.

**Phase 5: Tracking and payments.** Tracking page, TokenTicket, UPI deep link, paid/unpaid handling, order resume after reload, "Your order" chip on the menu page.
*Done when:* closing and reopening the tracking URL shows the right state, and the UPI link opens a UPI app on a phone.

**Phase 6: Records, stats, QR.** Orders history by date, Today stats, QR download, printable poster.
*Done when:* stats match the seeded data exactly (write a test), and the poster prints cleanly on A4 and A5.

**Phase 7: Polish and ship.** Complete Hindi strings, night mode, PWA install, accessibility pass, performance budget check, README with deploy steps (MongoDB Atlas, Render or Railway for the server, Vercel or Netlify for the client).
*Done when:* every screen has been checked in English and Hindi at 390px and 1280px, and Lighthouse meets the budget.

---

## 14. Testing and seed data

**Server tests (vitest + supertest + mongodb-memory-server):** token uniqueness under 20 parallel orders, server-side total ignoring client prices, status transition rules, closed vendor and sold-out rejection, vendor data isolation (vendor A cannot read or change vendor B's orders or menu), stats aggregation against a known fixture, rate limit on order creation.

**Seed (`npm run seed`, refuses to run when `NODE_ENV=production`):**
- Vendor "Sharma Ji Chai", phone `9999999999`, password `demo1234`, slug `sharma-ji-chai`, UPI ID `sharmaji@upi`, language `hi`.
- Categories and items: Chai (Masala chai ₹15 ☕, Adrak chai ₹20 ☕), Snacks (Samosa 2 pc ₹30 🥟, Bun maska ₹25 🍞, Maggi ₹40 🍜), Cold drinks (Nimbu soda ₹25 🍋 marked sold out, Cold coffee ₹50 🧋).
- About 12 orders today across all five statuses, mixed cash and UPI, spread over several hours, so the board, history and Today screens look real.

---

## 15. Definition of done and do-nots

**Done means:** the phase acceptance criteria pass, the server tests pass, no console errors in the browser, the screens match section 9 at both viewport sizes, and the README steps work from a clean clone.

**Do not:** add a payment gateway, Web Push, image uploads, Redux, CSS-in-JS, TypeScript or a chart library; trust client-sent prices, totals or tokens; store anything in `localStorage` beyond the JWT, language and theme preference, per-stall cart, and the list of recent order links; hardcode the app name; change the visual direction in section 8 without asking.
