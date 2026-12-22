# CLING Design System (`DESIGN.md`)

> Design Read: Classroom Python Clean Code platform for vocational school students and teachers, with a Technical Notebook aesthetic, dial ENERGY 2 / RHYTHM 2 / MOTION 1.
> Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Direction (5 Lines)

- **Product:** A browser-based Python compiler, PEP 8 analyzer, and classroom exam system for SMK students and teachers.
- **Character:** Exact, instructive, calm.
- **World:** Technical notebook and code workbench: crisp paper surfaces in light mode, low-glare slate workbench in dark mode, with high-contrast violet as the primary brand accent and emerald reserved for semantic pass states.
- **Moments:** The live Python code and PEP 8 score inspection panel, and clear numeric score readouts with tabular figures.
- **Signature:** Monospace code badges and `tabular-nums` Pylint score indicators framed by crisp hairline borders (`1px`).

## 1. Visual Theme & Atmosphere

CLING follows a Technical Notebook aesthetic built for vocational school computer labs and mobile study. Chrome remains neutral so Python syntax, Pylint diagnostics, and student scores hold primary visual attention. Both Light Mode (bright classroom projectors) and Dark Mode (long coding sessions) are first-class themes controlled via Tailwind `darkMode: 'class'` and CSS custom properties.

## 2. Color Palette & Roles (WCAG AA Verified)

Core palette: Slate neutral ramp + 1 deliberate Violet primary brand accent (`#6D28D9` light / `#A78BFA` dark ink). Semantic emerald, red, and amber appear strictly for success, error, and warning states paired with text or an icon.

| Role | Light Mode | Dark Mode | Verified Contrast |
|------|------------|-----------|-------------------|
| Canvas (`--bg-canvas`) | `#F8FAFC` | `#0F172A` | Base surface |
| Surface (`--bg-surface`) | `#FFFFFF` | `#1E293B` | Raised card/panel |
| Subtle Surface (`--bg-subtle`) | `#F1F5F9` | `#273449` | Table header, secondary panel |
| Border (`--border-default`) | `#CBD5E1` | `#475569` | Crisp canvas and table grid borders |
| Primary Ink (`--text-primary`) | `#0F172A` | `#F8FAFC` | 17.06:1 on canvas |
| Secondary Ink (`--text-secondary`) | `#334155` | `#CBD5E1` | 9.90:1 light / 12.02:1 dark |
| Muted Ink (`--text-muted`) | `#475569` | `#94A3B8` | 7.58:1 light / 5.71:1 dark |
| Primary Accent (`--accent`) | `#6D28D9` | `#7C3AED` | 7.10:1 light / 5.70:1 dark with `#FFFFFF` text |
| Accent Ink (`--accent-ink`) | `#6D28D9` | `#A78BFA` | 6.79:1 light / 6.56:1 dark canvas (5.38:1 surface) |
| Accent Tint (`--accent-tint`) | `#F5F3FF` | `#2E1065` | 8.19:1 light / 8.25:1 dark |
| Success (`--success`) | `#047857` | `#34D399` | Semantic pass states only |
| Danger (`--danger`) | `#B91C1C` | `#F87171` | Error states only |
| Warning (`--warning`) | `#B45309` | `#FBBF24` | Warning states only |

## 3. Typography Rules

- **UI / Reading:** `IBM Plex Sans` (`400`, `500`, `600`). Chosen for legibility in Indonesian and English technical instructions and data tables.
- **Code & Data:** `JetBrains Mono` (`400`, `500`, `600`). Reserved strictly for Python source code, Pylint diagnostic codes (`C0103`, `W0311`), and aligned numeric metrics (`tabular-nums`).
- **Scale & Hierarchy:**
  - Hero Display: `clamp(2rem, 4.2vw, 3.25rem)`, weight `600`, line-height `1.12`, tracking `-0.02em`.
  - Section Heading (`h2`): `1.5rem` to `1.875rem`, weight `600`.
  - Card / Panel Heading (`h3`): `1rem` to `1.125rem`, weight `600`.
  - Body: `1rem` (`16px`) / `0.875rem` (`14px` in dense app tables), line-height `1.5`.
  - Labels & Navigation: sentence case everywhere; no wide-tracked ALL-CAPS labels.

## 4. Component Stylings

- **Buttons:** Primary `bg-violet-700 hover:bg-violet-800 text-white rounded-lg min-h-[44px]`; Secondary neutral hairline border; Destructive `bg-red-700 hover:bg-red-800 text-white`.
- **Inputs & Selects:** `min-h-[44px] rounded-lg border` with visible `<label htmlFor>` and explicit `:focus-visible` outline (`2px solid var(--accent-ink)`).
- **Cards & Panels:** `rounded-xl border border-slate-300 dark:border-slate-600` with `20px` to `24px` padding; code/output canvases use `border border-slate-700 dark:border-slate-600`.
- **Tables:** Outer frame `rounded-xl border border-slate-300 dark:border-slate-600`; every header and data cell separated by crisp horizontal and vertical grid lines (`divide-x divide-y border-slate-300 dark:border-slate-600`).
- **Modals:** `rounded-2xl border shadow-xl` with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `Escape` key dismissal.
- **Icons:** Inline `1.75px` to `2px` stroke SVGs sized `16px` to `20px`, `aria-hidden="true"`. Zero decorative emoji.

## 5. Layout Principles

- **4px spacing grid:** Compact controls (`8px`, `12px`, `16px`), card padding (`20px` to `24px`), page gutters (`16px` mobile, `24px` desktop).
- **Content-driven composition:** Landing page uses an asymmetric split hero + two-part workflow section + role comparison. App screens fill the viewport with a persistent desktop sidebar (`240px` to `256px`) and fluid content up to `1280px`.
- **Whitespace:** Separates groups structurally; tighter spacing inside groups than between sections.

## 6. Depth & Elevation

- **Flat hairline & solid fills default:** Surfaces sit on `1px` crisp borders (`--border-default`) and solid, opaque fills with no `backdrop-blur`, no translucent surface washes (`bg-*/40`, `bg-*/60`), and no ambient shadows.
- **Selective elevation:** Neutral `shadow-lg` / `shadow-xl` reserved strictly for floating modals, drawers, and toast notifications.
- **Banned effects:** Zero colored glows (`shadow-purple-*`, `shadow-red-*`), zero ambient blur orbs, zero gradient text, zero one-sided decorative left stripes.

## 7. Do's and Don'ts

- **Do:** Pair every status color with a label or icon; keep `tabular-nums` on every score, countdown, and table figure; support both Light and Dark mode cleanly.
- **Do:** Keep motion at `150ms` transitions on `color`, `background-color`, `border-color`, and `opacity`, honoring `prefers-reduced-motion: reduce`.
- **Don't:** Use em dashes, exclamation-mark greetings, generic AI buzzwords, fake terminal dots, `transition-all`, or unverified metrics/dates.
- **Don't:** Ship clickable `<div>`/`<span>` elements or icon-only buttons without `aria-label`.

## 8. Responsive Behavior

- **Continuous reflow:** Verified across phone (`390px`), tablet (`768px`), laptop (`1024px`), and desktop (`1366px+`) with zero horizontal overflow.
- **Navigation collapse:** Desktop uses a CSS-driven persistent sidebar (zero hydration CLS); mobile uses a labeled `Menu` button opening a modal drawer mounted only while open.
- **Touch targets:** Every interactive control meets `44px x 44px` minimum hit area with at least `8px` spacing.

## 9. Agent Prompt Guide

- **Quick tokens:** Canvas `#F8FAFC` / `#0F172A`, Surface `#FFFFFF` / `#1E293B`, Primary Ink `#0F172A` / `#F8FAFC`, Accent `#6D28D9` / `#A78BFA`, Fonts `IBM Plex Sans` + `JetBrains Mono`.
- **Prompt pattern:** "Build [screen/component] for CLING using `DESIGN.md` tokens, `IBM Plex Sans` + `JetBrains Mono`, Light and Dark mode (`dark:` class), `min-h-[44px]` touch targets, semantic landmarks, and zero decorative emoji or colored glows."
