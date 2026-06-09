# Minimal — Shopify OS 2.0 Theme

A clean, black-and-white Shopify Online Store 2.0 theme with a modern, minimal
fashion/accessories aesthetic. Every section is JSON-template driven with full schemas,
so everything is editable in the Shopify theme editor.

## Features

| # | Feature | Where |
|---|---------|-------|
| 1 | Sticky announcement bar with rotating messages | `sections/announcement-bar.liquid` |
| 2 | Mega menu with image previews per category | `sections/header.liquid` |
| 3 | Homepage hero + featured products grid | `sections/hero.liquid`, `sections/featured-collection.liquid` |
| 4 | Product page: thumbnail gallery + hover zoom, color swatches, sticky ATC, trust badges, payment icons, accordion tabs | `sections/main-product.liquid` |
| 5 | UGC social-proof photo grid | `sections/ugc-social-proof.liquid` |
| 6 | Footer: newsletter, nav columns, payment icons, social | `sections/footer.liquid` |

## Structure

```
assets/        base.css, global.js
config/        settings_schema.json, settings_data.json
layout/        theme.liquid, password.liquid
locales/       en.default.json
sections/      all sections + header-group.json / footer-group.json
snippets/      icon, payment-icons, price, product-card, css-variables
templates/     index, product, collection, cart, page, blog, article,
               search, list-collections, password (JSON) + gift_card (liquid)
```

## Installing

1. **Zip the theme folder** (the `my-shopify-theme` directory contents must be at the
   zip root — `assets/`, `config/`, etc. at top level).
2. Shopify admin → **Online Store → Themes → Add theme → Upload zip file**.

Or with the Shopify CLI (recommended for development):

```bash
shopify theme dev      # live local preview
shopify theme push     # push to the store
```

## Required store setup

The theme reads from standard Shopify navigation menus and collections:

- **Navigation → `main-menu`**: top-level items with **2+ child links** render as an image
  mega menu. Child links pointing to **collections** automatically pull the collection
  image (or its first product image) as the preview. Items with 1 child render a simple
  dropdown. (Threshold is adjustable in Header settings.)
- **Navigation → `footer`**: used by the footer menu columns.
- **Featured collection** section: pick a collection in the theme editor.
- **Collection filters**: the collection page renders a faceted filter sidebar from
  Shopify's **Search & Discovery** app (free). Install it and add filters under
  *Search & Discovery → Filters*; they appear automatically. Filtering is JS-free
  (link/checkbox GET form) and degrades gracefully when no filters are configured.
- **Collection banner**: the collection page banner uses the collection's image
  (Collections → *Image*). Without one, it falls back to a centered title.
- **Search overlay**: the header search icon opens a full-width search panel
  (Esc / backdrop / × to close) instead of navigating away.
- **Free-shipping bar**: the cart page shows a progress bar toward a free-shipping
  threshold, configurable in *Cart* section settings (threshold + message text). It
  updates live as quantities change.
- **Cart drawer**: adding to cart opens a slide-out drawer (no page reload) and the
  header cart icon opens it too. Quantity +/− and Remove update live via `/cart/*.js`.
  Rendered once site-wide via `snippets/cart-drawer.liquid` (in `layout/theme.liquid`)
  and driven by `initCartDrawer()` in `assets/global.js`. Degrades gracefully: if JS or
  fetch is unavailable, add-to-cart and the cart icon fall back to the normal cart page.
- **Predictive search**: typing in the header search overlay shows live product
  suggestions from `/search/suggest.json` (`initPredictiveSearch`), with a "View all
  results" link to the full search page.
- **Scroll-reveal animations**: sections fade/rise into view on scroll
  (`initScrollReveal`, IntersectionObserver). Auto-disabled for `prefers-reduced-motion`
  and never hides content when JS is off (the hidden state is added by JS only).
- **Ambassadors / collaborations**: `sections/ambassadors.liquid` — portrait cards with
  name, role and quote. Added to the homepage; also available in any JSON template.
- **Quick view**: product cards show a "Quick view" button that opens a modal
  (`snippets/quick-view.liquid` + `initQuickView`) fetched from `/products/{handle}.js`
  with variant selection and add-to-cart that feeds the cart drawer.
- **Cart upsell**: the drawer shows a "You may also like" row from
  `/recommendations/products.json` (needs the Search & Discovery app for recommendations).
- **Country / currency selector**: a localization form in the footer
  (`initLocalization`), shown when the store has more than one market
  (Settings → Markets). Toggle in *Footer* section settings.

## Editing everything without code

This is a standard Online Store 2.0 theme — all content is editable from the Shopify
admin, no code required:

- **Sections & layout** — Online Store → Themes → **Customize**. Every content section
  (hero, bestsellers, collection list, brand story, ambassadors, logos, social feed,
  trust badges, footer, announcement bar) can be added, removed, reordered, and configured
  per page. Product/collection/cart/search pages have their own editable sections too.
- **Products, collections, menus, pages** — managed in the normal admin areas
  (Products, Collections, Navigation, Pages). The header mega-menu and footer columns read
  from your Navigation menus.
- **Theme-wide settings** — Customize → **Theme settings**: colors, fonts, page width,
  spacing, button radius, and a **Cart** group (recommendations heading + toggle).
- **Micro-copy in interactive components** (cart drawer, quick view, predictive search —
  e.g. "Add to cart", "You may also like", "View all results", "Continue shopping") is
  driven by the **language editor**: Online Store → Themes → ⋯ → **Edit default theme
  content**. Nothing in these components is hardcoded in JavaScript.

## Customizing

- **Colors / fonts / layout**: theme editor → **Theme settings** (black & white by default).
- **Announcement messages**: Header group → Announcement bar → add/remove *Message* blocks.
- **Product page layout**: product template → drag/add blocks (vendor, title, rating, price,
  variant picker, quantity, buy buttons, trust badges, payment icons, accordion).
- **Color swatches**: any product option named *Color*/*Colour* renders as round swatches;
  swatch fill uses the option value as a CSS color (e.g. `Black`, `Navy`). All other
  options render as selectable pills.

## Notes

- Variant selection, price, availability, gallery image sync, and URL updates are handled
  client-side in `assets/global.js` (no framework, vanilla JS).
- The hover-zoom and thumbnail strip live in the same file under `initProductGallery`.
- The sticky Add to Cart button is sticky on desktop (`.add-to-cart-wrap`) and shows a
  fixed bottom bar on mobile (`.sticky-atc-bar`) once the main button scrolls out of view.

## Design direction (reference: alcanside.com look-and-feel)

This build emulates the *layout, typography rhythm, and motion* of the premium **Impact**
theme aesthetic used by alcanside.com — using **original code and original content**. It is
a styled look-alike, not a copy of Impact's code or of any other store's copy/images.

**Design tokens** (theme editor → Theme settings, defaults set in `settings_data.json`):

| Token | Value | Notes |
|-------|-------|-------|
| Primary (text/buttons) | `#121212` | Near-black, softer than pure black |
| Secondary (bg/btn text) | `#ffffff` | |
| Borders | `#e5e5e5` | |
| Muted text | `#6b7280` | |
| Body font | **Inter** | Loaded from Google Fonts in `layout/theme.liquid`; set first in `snippets/css-variables.liquid`. (Inter isn't in Shopify's font picker, so the picker keeps *Assistant* as a fallback.) |
| Button radius | `4px` | |
| Page width | `1400px` | |
| Section spacing | `72px` | |

Shared motion lives in CSS vars (`--ease-standard`, `--motion-base`, `--motion-fast`).

**Homepage order** (`templates/index.json`) mirrors the reference flow:
`hero → trust badges (features-row) → bestsellers (featured-collection) → shop by category
(collection-list) → brand story → press logos (logo-list) → social feed (ugc-social-proof)`.
The announcement bar and newsletter live in `header-group` / `footer` respectively.

Two sections were added for this layout: `sections/collection-list.liquid` (category image
grid) and `sections/logo-list.liquid` (press/partner logo strip).

> To get a literal 99–100% match of alcanside.com specifically, license the **Impact** theme
> by Maestrooo from the Shopify Theme Store and configure it. This theme is a strong original
> look-alike, not a code-identical clone.
