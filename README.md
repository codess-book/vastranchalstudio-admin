# Vastranchal Studio: Admin Panel

React 19 + Vite + Tailwind CSS 4 + React Router + TanStack Query.

## Getting started

```bash
nvm use            # Node 22
npm install
npm run dev        # http://localhost:5174
```

The API must be running at `VITE_API_BASE_URL` (see `.env.development`). Sign-in and the Team
page use it; run `npm run seed:dev` in the API once for the owner's demo sign-in button;
invite staff and managers from the Team page. Other sections still use demo data in `src/demo/` until their API
section is built.

## Scripts

| Script            | Purpose                       |
| ----------------- | ----------------------------- |
| `npm run dev`     | Start the dev server          |
| `npm run build`   | Production build into `dist/` |
| `npm run preview` | Serve the production build    |
| `npm run lint`    | ESLint                        |
| `npm run format`  | Prettier                      |

A pre-commit hook (Husky + lint-staged) lints and formats staged files.

## Environments

| Branch        | Environment | Env file           |
| ------------- | ----------- | ------------------ |
| `development` | Development | `.env.development` |
| `main`        | Production  | `.env.production`  |

Only `VITE_*` variables reach the browser. **Never put secrets in these files.**
Personal overrides go in `.env.development.local` (git-ignored).

## Structure

```
src/
  app/          App root, providers, router
  config/       Validated environment config
  services/api/ Axios instance, apiClient, ApiError
  lib/          Configured third-party clients (query client)
  features/     Feature modules: api hooks + components per domain
  components/ui Shared, dumb UI components
  layouts/      Route layouts
  pages/        Route-level components (lazy-loaded)
  hooks/        Shared hooks
  utils/        Pure helpers
  styles/       Tailwind entry and design tokens
```

## Conventions

- Import with the `@/` alias, never long relative paths.
- All HTTP goes through `apiClient`; errors are always `ApiError`.
- Server state lives in TanStack Query; no server data in global stores.
- Auth uses httpOnly cookies; tokens are never stored in localStorage.
- Colours and fonts come from the `@theme` tokens in `styles/index.css`.
