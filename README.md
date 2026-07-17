# TV4Me

Personal app for tracking TV shows and episodes, built for [Vercel](https://vercel.com/) with [Neon](https://neon.tech/) Postgres.

## Tech stack

- **TanStack Start** with TanStack Router and Query
- **Vite** for development and production builds, deployed with **Nitro**
- **Better Auth** (email/password) with **Drizzle ORM** on **Neon**
- **The Movie Database (TMDB)** for TV metadata and images

## Environment variables

Create a `.env.local`; Vite loads it automatically for local development:

| Variable             | Purpose                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | Neon Postgres connection string                                                                            |
| `TMDB_READ_TOKEN`    | TMDB API read access token ([getting started](https://developer.themoviedb.org/reference/getting-started)) |
| `BETTER_AUTH_SECRET` | Long random secret for Better Auth                                                                         |
| `BETTER_AUTH_URL`    | Public origin of the app (e.g. `http://localhost:3000` in dev)                                             |

## Database migrations

SQL migrations live in [`drizzle/`](drizzle/). Apply them to your Neon branch (e.g. with Drizzle Kit, Neon console, or your usual migration runner).

```bash
pnpm db:generate   # alias: pnpm drizzle-kit generate — after schema changes
pnpm db:migrate    # alias: pnpm drizzle-kit migrate — apply SQL to DATABASE_URL
pnpm db:studio     # optional Drizzle Studio
```

## Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

To verify or run the production build:

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm start
```

Application routes live under `src/routes`. Parenthesized folders such as
`(app)` and `(auth)` organize route groups without changing their URL paths.

## Marathon CSV import

If you have a `marathon-tv-exports` folder (from Marathon TV), you can import `shows.csv` and `history-*.csv` into Postgres. **`Series ID` is treated as a TMDB TV id.**

```bash
pnpm import:marathon -- --user-id <better-auth-user-id>
# optional:
pnpm import:marathon -- --export-dir ./marathon-tv-exports --user-id <better-auth-user-id> --dry-run
```

You must pass `--user-id` or set `MARATHON_IMPORT_USER_ID`. The importer validates `Series ID`, skips malformed history rows, and writes inside a transaction so partial imports are not committed.

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB. See the in-app footer for the official attribution link.

## Screenshots

<p align="center">
  <img src="public/TV4Me.png" width="600px" alt="TV4Me screenshot"/>
</p>

## Contributors

<table>
  <tr>
     <td align="center"><a href="https://github.com/rollokd"><img src="https://github.com/rollokd.png" style="border-radius:50%;" width="120px;" alt="rollo-img"/><br /><sub><b><a href="https://www.linkedin.com/in/rollo-kennedy-dyson" title="linkedin">Rollo Kennedy-Dyson</a></b></sub></a><br /><a href="https://github.com/rollokd/splitease/commits?author=rollokd" title="Code">💻</a> <a href="#ideas-rollokd" title="Ideas & Planning">🤔</a> <a href="#review-rollokd" title="Reviewed Pull Requests">👀</a> <a href="#design-rollokd" title="Design">🎨</a> <a href="#maintain-rollokd" title="Maintenance">🚧</a></td>
  </tr>
</table>
