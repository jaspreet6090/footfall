# Footfall

Privacy-friendly website analytics. Add one `<script>` tag to a site and see visitors, pages, sources, countries, devices and custom events. No cookies, no IP addresses stored, no consent banner needed.

Live at **[footfall.jaspreet.dev](https://footfall.jaspreet.dev)**.

- **Tiny tracker**: 2.5 KB minified, about 1.3 KB gzipped, no dependencies.
- **Works with single-page apps**: client-side route changes in React, Next.js, Vue and others are counted automatically.
- **The metrics that matter**: unique visitors, visits, pageviews, bounce rate, visit duration, plus a comparison with the previous period.
- **Breakdowns and filters**: sources, UTM medium and campaign, top and entry pages, countries, browsers, OS, devices. Click any row to filter the whole dashboard by it.
- **Custom events and goals**: `footfall("Signup")` or `data-footfall-event="Signup"`, with conversion rates.
- **Live visitor count**, public read-only share links, several sites per account.
- **Live demo**: a public dashboard full of sample traffic at `/demo`, no sign-up or cookie needed.
- **Runs anywhere**: a Next.js app and Postgres. Local development needs nothing installed, because it uses an embedded Postgres.

## Quick start

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

`npm run dev` builds the tracker, creates the local database in `.data/` and starts the app on http://localhost:3000. Pass a port if 3000 is taken: `npm run dev -- -p 3105`.

To get realistic data to look at, load the demo data. The local database allows one process at a time, so stop the dev server first:

```bash
npm run db:seed
```

This creates:

- **Acme Docs**, a site with 60 days of made-up traffic, shown at `/demo` (press **Try the demo** on the home page);
- the demo account that owns it. To see the app from the inside, sign in with the email and password at the top of [`scripts/seed.ts`](scripts/seed.ts);
- **Local playground**, a site for `localhost`. Open `/playground`, click around and press the event buttons, then watch the numbers arrive on its dashboard.

The demo account is read-only: saving changes is refused. To try adding and editing sites, sign up for your own account at `/signup`.

## Adding it to a website

Sign up, add your domain, and paste the snippet you're given into the `<head>` of every page:

```html
<script defer data-site="example.com" src="https://footfall.jaspreet.dev/script.js"></script>
```

Send custom events from your own code:

```js
footfall("Signup", { props: { plan: "pro" } });
```

Or with no JavaScript at all:

```html
<button data-footfall-event="Newsletter">Subscribe</button>
```

The in-app docs at `/docs` cover single-page apps, outbound link tracking, excluding your own visits, serving the script from your own domain to get past ad blockers, and troubleshooting.

## How it works

```
 your site                       Footfall (Next.js)                     Postgres
┌───────────────┐  POST          ┌─────────────────────────────┐        ┌──────────┐
│ /script.js    │ ─────────────▶ │ /api/event                  │ ─────▶ │ events   │
│ pageviews     │  text/plain,   │  bot filter, rate limit,    │ insert │ sites    │
│ engaged time  │  no preflight  │  validate, parse UA,        │        │ salts    │
│ custom events │                │  hash visitor, sessionize   │        │ users    │
└───────────────┘                └─────────────────────────────┘        └──────────┘
                                 ┌─────────────────────────────┐             │
                                 │ /sites/[id] dashboard       │ ◀── SQL ────┘
                                 │  aggregates in the site's   │  aggregates
                                 │  time zone, on every request│
                                 └─────────────────────────────┘
```

- **Tracker** ([`tracker/footfall.js`](tracker/footfall.js)): sends a pageview on load and on every route change. When the tab is hidden or the visitor moves to another page, it reports how long the page was visible. Requests go out with `sendBeacon` or `fetch(..., { keepalive: true })` as `text/plain`, so browsers send no CORS preflight.
- **Ingest** ([`src/lib/ingest`](src/lib/ingest)):
  - drops bots and headless browsers;
  - limits each IP address to 120 events a minute;
  - checks the page's hostname belongs to the site's domain;
  - removes query strings;
  - works out the traffic source from the referrer and UTM tags;
  - parses the user agent into browser, OS and device.
- **Sessions**: an event joins the visitor's current session if it arrives within 30 minutes of their last one. Each event keeps its session's entry source and UTM tags, so filtering by source filters whole visits.
- **Dashboard** ([`src/lib/stats`](src/lib/stats)): every number is plain SQL over the `events` table, run in the site's time zone. Pages stream in behind skeletons and refresh in place when you change the period or a filter.

## Privacy

Footfall never stores IP addresses, full user agents, cookies or anything else that identifies a person. To tell visitors apart it stores:

```
visitor_id = sha256(daily_salt + site_id + ip + user_agent)
```

A new random salt is made every day and the old one deleted. After midnight, nobody (including you) can link a visitor id back to an IP address, or link Monday's visitor to Tuesday's. The cost is that unique visitors across several days are approximate, as with every cookieless tool.

What is kept per event:

- path, without the query string;
- referring site, origin and path only;
- UTM tags;
- country, from your host's geo header;
- browser, OS and device type;
- time on page.

## Deploying

Any host that runs Next.js works. Production needs a real Postgres (14 or newer): the embedded database is for local development.

### Vercel + Neon (or Supabase)

1. Import the repository in Vercel.
2. Add a Postgres database. In the Vercel project, Storage → Neon creates one and sets `DATABASE_URL` for you. Otherwise paste any Postgres connection string into `DATABASE_URL`. Pooled connection strings work: Footfall turns off prepared statements so it runs through PgBouncer and similar poolers. Keep the database in the same region as your Vercel functions.
3. Set `APP_URL` to the address the app will live at, and add that domain in Vercel. Add `DEMO_ENABLED=true` if you want the public demo.
4. Deploy. Vercel runs `npm run vercel-build`, which applies new migrations before building, so the tables are created automatically.
5. Open the site and create your account. Then set `DISABLE_SIGNUP=true` and redeploy if the instance is just for you; the landing page then hides its sign-up buttons.

Environment variables are read at build time by the static pages, so redeploy after changing any of them.

#### The demo

Set `DEMO_ENABLED=true` to show **Try the demo** buttons on the landing and sign-in pages. They open `/demo` in a new tab: a public, read-only dashboard for one site, *Acme Docs*, full of made-up traffic. Visitors don't sign in and get no cookie, so anyone signed in to their own account stays signed in. Nothing to seed:

- The first visit creates the demo site and the account that owns it, with a random password nobody knows.
- Its data covers the last 60 days. When a visitor arrives and the data is more than 3 hours old, it is rebuilt after the page loads. After more than a day, the visitor waits a few seconds while it's rebuilt first.
- Every filter, period and comparison works. There's nothing to change, so nothing to protect.

### A server or container

```bash
npm ci
npm run build
DATABASE_URL="postgres://..." npm run db:migrate
DATABASE_URL="postgres://..." npm start
```

Run `npm run db:migrate` again after pulling changes that add files to `db/migrations/`. Migrations already applied are skipped.

Put the app behind a reverse proxy that sets `X-Forwarded-For`. Otherwise every visitor looks like the proxy and is counted as one person.

## Environment variables

| Variable | Default | What it does |
| --- | --- | --- |
| `DATABASE_URL` | embedded database in `.data/` | Postgres connection string. Required in production; on Vercel, Netlify and Lambda the app refuses to start without it. |
| `DATABASE_POOL_MAX` | `5` | Database connections per server instance. |
| `APP_URL` | worked out from the request | Public address of the app, used in install snippets, share links and link previews. Docs and the landing page fall back to `https://footfall.jaspreet.dev`. |
| `DISABLE_SIGNUP` | off | `true` stops new accounts being created and hides the sign-up buttons. |
| `GOOGLE_SITE_VERIFICATION` | unset | Google Search Console's HTML-tag code (the `content` value), added as a meta tag. |
| `DEMO_ENABLED` | on locally, off in production | `true` turns on `/demo` and its **Try the demo** buttons (see "The demo"). |
| `SOURCE_URL` | unset | Link to the source code, shown on the landing page and in the footer. |
| `NEXT_PUBLIC_SELF_TRACK_DOMAIN` | off | Track Footfall's own landing page with Footfall. Add the domain as a site first. |

See [`.env.example`](.env.example).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Build the tracker, migrate, start the dev server. |
| `npm run build` / `npm start` | Production build and server. |
| `npm run db:migrate` | Apply new SQL files from `db/migrations/`. |
| `npm run db:seed` | Load demo data into the local database. Refuses a real database unless you add `-- --force`; production doesn't need it (see "The demo"). |
| `npm run vercel-build` | What Vercel runs: migrate, then build. |
| `npm run tracker:build` | Minify `tracker/footfall.js` into `public/script.js`. |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint. |

## Project layout

```
tracker/footfall.js        the script sites embed (built to public/script.js)
db/migrations/             plain SQL migrations
scripts/                   migrate, seed, tracker build
src/app/api/event          ingest endpoint
src/app/(app)/sites        dashboard, site settings, add site
src/app/share/[siteId]     public dashboards
src/app/demo               the public demo dashboard
src/app/(marketing)        landing page, docs, about, privacy, cookies and terms
src/app/playground         local test site for the tracker
src/lib/config.ts          app name, tagline and deployment settings
src/lib/demo.ts            demo account and its made-up traffic
src/lib/ingest             validation, UA parsing, attribution, visitor hashing
src/lib/stats              dashboard queries and URL state
src/lib/auth               password hashing (scrypt) and database sessions
src/components/dashboard   charts, tables, filters
```

## Known limits

- **Rate limits are kept in memory**, so each server instance counts separately. Behind many serverless instances the 120-a-minute limit is looser than it looks. A shared store such as Redis would fix that.
- **Unique visitors over several days are approximate**, because visitor ids reset daily (see Privacy).
- **No rollup tables yet.** Queries read raw events, which stays fast up to a few million events per site. Beyond that, add daily rollups.
- **No data retention job.** Events are kept until you delete the site.
- **Accounts are minimal**: email and password, no email verification or password reset, one owner per site.

## Built with

Next.js 16 (App Router, Partial Prerendering), React 19, Tailwind CSS 4, Drizzle ORM, Postgres (postgres.js in production, PGlite locally), Recharts, Zod, Bowser and isbot.

## Author

Designed and developed by **Jaspreet Singh**, the original author and copyright holder.

- Portfolio: [jaspreet.dev](https://jaspreet.dev)
- GitHub: [github.com/jaspreet6090](https://github.com/jaspreet6090)
- LinkedIn: [linkedin.com/in/jaspreetsingh6090](https://www.linkedin.com/in/jaspreetsingh6090)
- Email: [jaspreetsingh6090@gmail.com](mailto:jaspreetsingh6090@gmail.com)

## License

Copyright © 2026 Jaspreet Singh.

- **The app** is open source under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). You can use, study, change and share it. If you distribute it, or run a modified version as a service for others, you must release your changes under the same license and keep the copyright notices.
- **The tracking script** ([`tracker/`](tracker)) is also under the [MIT License](tracker/LICENSE), so any website can embed it without taking on the AGPL.
- **Commercial license:** to use Footfall without the AGPL's conditions, email [jaspreetsingh6090@gmail.com](mailto:jaspreetsingh6090@gmail.com).

See [`NOTICE`](NOTICE).
