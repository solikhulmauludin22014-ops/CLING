---
name: fullstack-clean-code
description: Use when writing, refactoring, or reviewing code in this project (Laravel/PHP backend, React + TypeScript + CSS frontend, PostgreSQL database). Enforces clean code, security, performance, and testing conventions.
---

# Fullstack Clean Code (Laravel · React TS · CSS · PostgreSQL)

## General rules
1. Read nearby code first and match its conventions.
2. Make the smallest change that solves the problem; no unrelated refactors.
3. Names reveal intent. No abbreviations, no magic numbers or strings.
4. Functions do one thing; prefer early returns over deep nesting.
5. Comments explain *why*, not *what*. Delete dead code, never comment it out.

## Laravel / PHP
- Start files with `declare(strict_types=1);`. Type every parameter, return, and property.
- Follow PSR-12 via Laravel Pint. Static analysis with Larastan.
- **Thin controllers**: validate (Form Request) -> call an Action/Service -> return a Resource.
  Business logic never lives in controllers, models, or Blade/route closures.
- One Action/Service class = one responsibility (e.g. `CreateBookingAction`).
- Use Form Requests for validation, Policies/Gates for authorization, API Resources for output.
  Never return raw models or `$request->all()`.
- Use PHP Enums for fixed sets of values; cast them in the model.
- Mass assignment: define `$fillable` explicitly. Never use `$guarded = []`.
- Use route model binding and named routes.
- Call `env()` only inside `config/*.php`; everywhere else use `config()`.
- Wrap multi-step writes in `DB::transaction()`. Move slow work (email, exports, third-party calls) to queued jobs.
- Avoid N+1: eager load with `with()`; enable `Model::preventLazyLoading()` outside production.
- Dependency injection over facades inside domain/service classes.
- Log with context, throw domain-specific exceptions, never swallow exceptions.

## PostgreSQL
- Migrations: never edit a migration that has been merged; add a new one. Always write `down()`.
- Naming: snake_case, plural tables, `{singular}_id` foreign keys.
- Every relation gets a real foreign key constraint with an explicit `onDelete` rule.
- Index foreign keys and columns used in `WHERE`/`ORDER BY`/`JOIN`. Verify with `EXPLAIN ANALYZE`.
- Enforce integrity in the database too: `NOT NULL`, `UNIQUE`, `CHECK`.
- Money = integer (smallest unit) or `numeric`; never `float`.
- Prefer `timestamptz` (`timestampsTz()`) for time data; store UTC.
- Use `jsonb` (not `json`) for semi-structured data; add GIN index only when queried.
- Soft deletes + uniqueness: use a partial unique index (`WHERE deleted_at IS NULL`).
- Never `SELECT *` in hot paths; select needed columns. Paginate every list (cursor pagination for large tables).
- Never concatenate user input into SQL; use bindings/Eloquent/Query Builder.

## React + TypeScript
- `strict: true`. No `any` (use `unknown` + narrowing). No non-null `!` without a comment.
- Function components only. Type props with `type`/`interface`; no inline prop types repeated across files.
- Small components (one purpose, ~150 lines max). Extract logic into custom hooks (`useXxx`).
- Feature-based folders: `features/booking/{components,hooks,api,types}.ts`.
- Server state -> TanStack Query (or Inertia props); UI state -> local `useState`; avoid global state unless truly shared.
- Derive values during render; don't copy props into state. Use `useEffect` only to sync with external systems.
- Validate forms and API responses with a schema (e.g. Zod); keep frontend types in sync with Laravel API Resources.
- Stable `key` props (ids, never array index for dynamic lists).
- Accessibility: semantic HTML, labelled inputs, keyboard support, visible focus.
- Handle loading, empty, and error states for every async view. Add error boundaries at route level.
- ESLint + Prettier. Avoid premature `useMemo`/`useCallback`; add only after measuring.

## CSS
- One styling approach per project (CSS Modules or Tailwind); don't mix ad hoc.
- Design tokens as CSS custom properties (`--color-primary`, `--space-4`); no hardcoded colors/spacings repeated.
- Mobile-first with `min-width` media queries; use `rem` and relative units.
- Low specificity: class selectors only, no `!important`, no ID selectors, no deep nesting (max 3 levels).
- Layout with Flexbox/Grid, not floats or fixed pixel hacks.
- Keep `:focus-visible` styles; respect `prefers-reduced-motion` and `prefers-color-scheme`.

## Security
- Keep CSRF protection on; use Sanctum/session auth correctly; rate-limit auth and public endpoints.
- Authorize every action server-side; hiding a button in React is not security.
- Never trust client input; never expose stack traces or secrets. `.env` stays out of git.
- Avoid `dangerouslySetInnerHTML`; if unavoidable, sanitize first.

## Testing
- Backend: Pest/PHPUnit feature tests per endpoint (success, validation error, unauthorized). Use factories, not manual inserts.
- Frontend: Vitest + Testing Library; test behavior, not implementation details.
- Every bug fix gets a regression test.

## Before declaring done, run
```bash
./vendor/bin/pint --test
./vendor/bin/phpstan analyse
php artisan test
npm run lint
npx tsc --noEmit
npm test
```
Then confirm: no leftover `dd()`/`console.log`, no secrets, migrations run cleanly on a fresh DB, docs updated if behavior changed, and summarize what changed and why.