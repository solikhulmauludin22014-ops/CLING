# CLING Design System Master (`design-system/cling/MASTER.md`)

Single source of truth generated for CLING (Clean Learning Integrated Gateway) following the `ui-ux-pro-max` and `design-system` 3-layer token architecture.

## Core Identity

- **Product Type:** Vocational School Python Clean Code LMS & Online Compiler
- **Theme Support:** Light Mode + Dark Mode (`darkMode: 'class'` in Tailwind)
- **Typography:** `IBM Plex Sans` (UI & prose) + `JetBrains Mono` (code, Pylint IDs, `tabular-nums` figures)
- **Primary Accent:** Violet (`#6D28D9` light / `#7C3AED` dark fill / `#A78BFA` dark ink)
- **Semantic Success:** Emerald (`#047857` light / `#34D399` dark ink) reserved for pass states only
- **Neutral Ramp:** Slate (`#F8FAFC` to `#0F172A`)

## Token Files

- Machine-readable W3C DTCG tokens: [tokens.json](tokens.json)
- CSS custom properties: [tokens.css](tokens.css)
- Brand identity & voice: [../../docs/brand-guidelines.md](../../docs/brand-guidelines.md)
- Full visual specification: [../../DESIGN.md](../../DESIGN.md)

## Next.js 16 Stack Rules Applied

1. Route-level error boundaries (`app/error.tsx`, `app/global-error.tsx`) and custom 404 (`app/not-found.tsx`).
2. Route loading UI (`app/loading.tsx`) and non-blocking `ThemeProvider` (no `return null` before hydration).
3. Security headers including Content-Security-Policy in `next.config.js`.
4. Dynamic `import('xlsx')` for spreadsheet export so initial bundle stays lean.
5. `useSyncExternalStore` for browser storage/theme/language hydration with zero `set-state-in-effect`.

## Pre-Delivery Accessibility & UX Checklist

- Contrast verified >= 4.5:1 for normal text and >= 3:1 for large text and non-text borders in both themes.
- Minimum `44px x 44px` tap targets with >= `8px` spacing.
- Keyboard navigation (`Tab`, `Enter`, `Space`, `Escape` on modals/drawers) and visible `:focus-visible` ring.
- `prefers-reduced-motion: reduce` disables non-essential motion.
- Zero emoji icons, zero `transition-all`, zero horizontal overflow on 390px viewports.
