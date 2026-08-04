# Unicover

Unicover is a class project for international students looking for Bachelor's
programs. It collects a student's education and preferences, then helps them
explore verified university and program information.

## Built with

- Next.js, React, and TypeScript
- Tailwind CSS
- Supabase for the database
- Clerk for sign-in
- Mapbox for the university map

## Run it locally

You need Node.js 20 or newer and accounts for the services listed in
`.env.example`.

1. Clone the repository and open the project folder.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your own keys.
4. Run `npm run dev`.
5. Open [http://localhost:3000](http://localhost:3000).

Use `npm run check` to run TypeScript and ESLint. The other test commands are
listed in `package.json`.

## Folders

- `src/app` contains the pages and server actions.
- `src/components` contains shared React components.
- `src/lib` contains catalog, qualification, and Supabase code.
- `supabase` contains database migrations and database tests.
- `tests` contains the TypeScript tests.
