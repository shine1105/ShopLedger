# ShopLedger working guide

## Stack
- Node.js application using Express 4 and body-parser 1.
- Browser interface is static HTML, JavaScript, and CSS in `public/`.
- Application data is stored in `data/db.json` through `lib/store.js`.

## Module map
- `routes/products.js` — product and active coupon lookup endpoints.
- `routes/orders.js` — order list/detail/create and cancel endpoints.
- `routes/customers.js` — customer list and Khata settlement endpoints.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — coupon normalization, lookup, validation, and discount calculation.
- `lib/dates.js` — today, date-key normalization, and fiscal-year helpers.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, reservation, release, and summary.
- `lib/invoice.js` — invoice figures and printable HTML rendering.
- `lib/ledger.js` — customer balances, Khata order charges, reversals, and settlements.
- `lib/orders.js` — order creation, lookup, cancellation, and listing.
- `lib/pricing.js` — subtotal, coupon discount, and checkout totals calculation.
- `lib/reports.js` — dashboard summary and GST reconciliation calculations.
- `lib/store.js` — JSON database read/write and audit-log append.
- `lib/tax.js` — GST rate resolution and CGST/SGST split.

## Commands
- Start the app: `npm start` (runs `node server.js`).
- Run tests: `node --test`.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; they use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Invoice total and GST breakdown do not match what the customer was billed.
Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
