# ClockHub

ClockHub is a role-based shift management system built with Next.js (App Router), Prisma, PostgreSQL, and JWT authentication.

## What the project does

- Auth with `access_token` + `refresh_token` (cookies)
- Role-based access control (ADMIN, MANAGER, EMPLOYEE)
- Schedule management (create, list, update, cancel/soft-delete)
- Audit log for critical actions
- User management panel for admins (role/status updates)
- Route protection with middleware + API-side auth checks

## Tech stack

- Next.js 16 + React 19
- Prisma 7 + PostgreSQL (`@prisma/adapter-pg`)
- Tailwind CSS 4
- Sonner (toasts)
- JWT (`jsonwebtoken`)

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Create env file from template:

```bash
cp .env.example .env
```

3. Fill required variables in `.env`:

- `DATABASE_URL`
- `DIRECT_URL`
- `JWT_SECRET`

4. Run Prisma migrations and seed:

```bash
npx prisma migrate dev
npx prisma db seed
```

5. Start development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev`: start development server
- `npm run build`: production build
- `npm run start`: run production build
- `npm run lint`: lint codebase

## Default seeded admin

If you run the seed script, an admin user is created:

- Email: `admin@clockhub.com`
- Password: `admin123`

Use only for local/dev environments.
