# Zynk website

Zynk website with accounts: free tap profiles, NFC cards and smart stands for Sri Lanka.

## Run it
```
npm start            # or: node server/server.js
```
Open http://localhost:3000. No `npm install` needed; the server uses only built-in Node modules (Node 18+).
Settings: `PORT` (default 3000), `DATA_DIR` (default `server/data`), `COOKIE_SECURE=1` when served over HTTPS.

Without the server (opening the HTML files directly or on a static host), the account pages run in **demo mode**: accounts are stored in that browser only, and the dashboard shows buttons to switch plans so you can see the banner change.

## Pages
| File | Page | Contents |
|---|---|---|
| `index.html` | Home | Hero with tap animation, how it works, two paths (cards / solutions), pricing teaser |
| `cards.html` | Business Cards | Profile builder with Free / Pro / Card banner demo, 3D card designer, features |
| `solutions.html` | Business Solutions | Segments, scroll story (menu, reviews, Wi-Fi, socials), dashboard, multilingual menu, savings calculator, business pricing |
| `pricing.html` | Pricing | Four plans, comparison table, FAQ |
| `about.html` | About | Story, principles, contact details |
| `signup.html` | Sign up | Creates an account and claims the zynk.lk link (`signup.html#pro` or `#business` preselects a plan) |
| `login.html` | Log in | Email, mobile or link + password |
| `dashboard.html` | Dashboard | Tabs: Overview (views, taps, saves, contacts, 14-day chart, profile strength), Profile (Photo Builder, cover, 3 layouts, accent colour, 23 social quick-adds, links, gallery, live preview), Share & QR (clean QR, colour, NFC card front/back), Contacts (Exchange leads, CSV export), Plan & cards |
| `p.html` | Public profile | Served at `/u/<name>`. Save contact (vCard with photo), Exchange contact form, social icon grid, gallery lightbox, tap tracking. Free plans show the Zynk banner with a 3-second Continue |

## Shared files
- `styles.css`: all styles. Colours are tokens on `:root` with light and dark sets.
- `main.js`: all behaviour. Each feature only runs if its elements are on the page.
- `icons.js`: SVG icon sprite, injected at the top of each page.
- `app.js`: accounts and profiles. Uses the server API when `/api/health` answers, demo mode otherwise.
- `dashboard.js`, `profile.js`: dashboard and public profile behaviour.
- `photo.js`: Photo Builder (crop, zoom, rotate, brightness, finishes) and gallery image compression. Photos are stored as compressed JPEG data (profile ≤ 250 KB, cover ≤ 400 KB, 6 gallery photos ≤ 300 KB each).
- `server/server.js`: static files + API (`/api/signup`, `/api/login`, `/api/logout`, `/api/me`, `/api/profile`, `/api/orders`, `/api/u/<name>`, `/api/u/<name>/event`, `/api/u/<name>/lead`, `/api/leads/delete`). Passwords hashed with scrypt, HttpOnly session cookies, login rate limit, JSON-file storage in `server/data/db.json`.
- `server/admin.js`: manage accounts with the server stopped.

## Admin
```
npm run admin -- list
npm run admin -- orders
npm run admin -- set-plan <username> pro
npm run admin -- order-status <username> <orderId> shipped
```
Setting a plan to `pro` or `card` removes the Zynk banner from that profile. There are no online payments yet: card and Pro requests appear in `orders`, and you confirm them by hand.

## Page transitions
Pages fade and blur between each other. Chrome, Edge and Safari 18+ use cross-document View Transitions (CSS only); other browsers get a short JS fade.

## Design
Monochrome: neutrals and ink, with frosted glass surfaces. Colour is reserved for status and for each user's own profile accent (six muted options). Social icons are from Simple Icons (CC0).

## Light and dark theme
The site follows the visitor's system setting. The sun/moon button in the nav switches theme, and the choice is saved in `localStorage` (`zynk-theme`) and applied before the page paints.

## Before launch
- Prices (Pro LKR 490/month, cards from LKR 2,500, stands LKR 2,900–3,500) are placeholders from the business plan.
- Photos are stored inside the JSON file. Before launch, move images to object storage (for example S3 or Cloudflare R2) and serve them by URL.
- The JSON-file store suits a pilot. Move to a database (for example PostgreSQL or SQLite) before thousands of users.
- Add password reset and email/SMS verification before public launch.
- Contact details on `about.html` (`hello@zynk.lk`, WhatsApp number) are placeholders.
- Dashboard numbers, "Café Lagoon" and "Nadeesha Perera" are sample content.
