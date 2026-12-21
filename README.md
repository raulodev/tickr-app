# Tickr Web

The Next.js frontend for Tickr, an issue tracker for small teams. It connects to the
Tickr API and uses GitHub for sign-in.

## Features

- Landing page and GitHub sign-in.
- Dashboard with issue metrics: status, risk, flow and times.
- Projects with a name and a short key.
- Issue list with comments, labels, history and a rich text description editor.
- Agile board with sprints, drag and drop, and a backlog.
- Tenant members and roles.
- Project-level access: admins assign projects to members.
- Dark and light theme.
- Interface in English and Spanish.

## Tech stack

- Next.js 16 (App Router, Turbopack) and React 19.
- TypeScript and Tailwind CSS 4.
- TanStack Query and Orval for the API client.
- NextAuth for authentication.
- next-intl for translations.
- shadcn/ui and Base UI for components.

## Setup

Requirements: Node.js and pnpm.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

The development server runs at [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Public URL of the Tickr API. |
| `INTERNAL_API_URL` | Optional. Private API URL for server-side requests, for example when the Next.js container cannot reach the API through `NEXT_PUBLIC_API_URL`. If unset, `NEXT_PUBLIC_API_URL` is used. |
| `NEXTAUTH_URL` | Base URL of this app. |
| `NEXTAUTH_SECRET` | Secret for NextAuth. Generate one with `openssl rand -base64 32`. |
| `GITHUB_ID` | GitHub OAuth app client ID. |
| `GITHUB_SECRET` | GitHub OAuth app client secret. |

## Commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server. |
| `pnpm build` | Build for production. |
| `pnpm start` | Run the production server. |
| `pnpm lint` | Run ESLint. |
| `pnpm exec orval` | Regenerate the API client from the API schema. |

## API client

The API client in `generated/api` is generated with Orval from the OpenAPI schema of the
Tickr API. The schema URL is set in `orval.config.ts` and defaults to
`http://127.0.0.1:8000/api-json`. Start the API before you regenerate the client.

## Project structure

| Path | Contents |
| --- | --- |
| `app/` | Routes, layouts and providers. |
| `features/` | Feature components: auth, board, issues, metrics, projects, tenant. |
| `components/` | Shared UI components. |
| `generated/api/` | Generated API client and models. Do not edit by hand. |
| `lib/` | Axios instance, cookies and helpers. |
| `messages/` | Translation files (`en.json`, `es.json`). |
| `i18n/` | next-intl request configuration. |
| `stores/` | Zustand stores. |
| `proxy.ts` | Route guard. Redirects signed-out users to `/login`. |

## Internationalization

All user-facing strings come from `next-intl` with `useTranslations`. Each key must exist
in `messages/en.json`. Add other languages in `messages/`.

## Docker

```bash
docker build -t tickr-web .
docker run -p 3000:3000 tickr-web
```

The image uses the Next.js standalone output. Set the environment variables above when you
run the container.
