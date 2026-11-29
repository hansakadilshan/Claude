# Zynk website

Static marketing site for Zynk: free tap profiles, NFC cards and smart stands for Sri Lanka. No build step. Open `index.html` in a browser or upload the folder to any static host.

## Pages
| File | Page | Contents |
|---|---|---|
| `index.html` | Home | Hero with tap animation, how it works, two paths (cards / solutions), pricing teaser |
| `cards.html` | Business Cards | Profile builder with Free / Pro / Card banner demo, 3D card designer, features |
| `solutions.html` | Business Solutions | Segments, scroll story (menu, reviews, Wi-Fi, socials), dashboard, multilingual menu, savings calculator, business pricing |
| `pricing.html` | Pricing | Four plans, comparison table, FAQ |
| `about.html` | About | Story, principles, contact details |
| `signup.html` | Sign up | Account form with plan choice (`signup.html#pro` or `#business` preselects a plan) |

## Shared files
- `styles.css`: all styles. Colours are tokens on `:root` with light and dark sets.
- `main.js`: all behaviour. Each feature only runs if its elements are on the page.
- `icons.js`: SVG icon sprite, injected at the top of each page.

## Light and dark theme
The site follows the visitor's system setting. The sun/moon button in the nav switches theme, and the choice is saved in `localStorage` (`zynk-theme`) and applied before the page paints.

## Before launch
- Prices (Pro LKR 490/month, cards from LKR 2,500, stands LKR 2,900–3,500) are placeholders from the business plan.
- The sign-up form is not connected to a backend.
- Contact details on `about.html` (`hello@zynk.lk`, WhatsApp number) are placeholders.
- Dashboard numbers, "Café Lagoon" and "Nadeesha Perera" are sample content.
