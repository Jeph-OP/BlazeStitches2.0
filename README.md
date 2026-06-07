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
