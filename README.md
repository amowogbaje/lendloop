# LendLoop

A neighborhood tool-lending board. Neighbors list tools they can spare, borrow what they need
for a date range, and get reminded when something is overdue.

**Stack:** Next.js (App Router), Clerk (sign-in), Convex (data and backend logic), n8n
(automation), TypeScript. Local environment runs in Docker.

## What it does

- **Public page:** name, tagline, and a read-only list of available tools (name and category
  only, no owner details), plus a **Sign in to lend or borrow** button.
- **Signed-in users:** list tools, request to borrow for a date range, approve or decline
  requests on their own tools, mark loans returned, browse all tools filtered by category, and
  see My listings, My requests and Incoming requests.
- **Admins:** remove any listing, see all loans, mark a lender as Trusted Lender, and see recent
  automation activity including failures.
- **Automation:** request notifications and daily overdue reminders run in n8n, with signed
  webhooks, idempotent write-backs, retries and an error workflow.

## Design

The interface follows an iOS-leaning design: large titles, grouped lists, bottom sheets, pill buttons,
and a frosted tab bar on phones. On desktop the same screens sit beside a green sidebar. The borrow
flow uses a date-range calendar that blocks past days, days already booked, and anything beyond the
30-day limit (the server checks all of it again). Listing a tool is a two-step sheet: name and
category, then condition and description.

| Desktop | Phone |
| --- | --- |
| ![Landing page on desktop](docs/screenshots/desktop-landing.jpg) | ![Landing page on a phone](docs/screenshots/phone-landing.jpg) |
| ![Overview on desktop](docs/screenshots/desktop-overview.jpg) | ![Overview on a phone](docs/screenshots/phone-overview.jpg) |
| ![Browse tools on desktop](docs/screenshots/desktop-browse.jpg) | ![Incoming requests on a phone](docs/screenshots/phone-incoming.jpg) |
| ![Borrow sheet on desktop](docs/screenshots/desktop-borrow-sheet.jpg) | ![Borrow sheet on a phone](docs/screenshots/phone-borrow-sheet.jpg) |
| | ![List a tool on a phone](docs/screenshots/phone-list-a-tool.jpg) |

Screenshots are rendered from the real components with sample data. Tools show a category icon
instead of a photo, because the data model stores no images.

## Quick start (everything in Docker)

Prerequisites: Docker with Compose v2, and a free [Clerk](https://clerk.com) application.

1. **Clerk setup** (Consumer application, Next.js)
   - Copy the publishable key and secret key from the API keys page.
   - Open the [Convex integration setup](https://dashboard.clerk.com/apps/setup/convex) and click
     **Activate Convex integration**. This adds `aud: "convex"` to the session token and shows your
     **Frontend API URL** (looks like `https://verb-noun-1234.clerk.accounts.dev`). Copy it.
   - In the Clerk dashboard, open **Sessions** > **Customize session token** and make the claims
     look like this (the `aud` line is already there after activation):
     ```json
     {
       "aud": "convex",
       "email": "{{user.primary_email_address}}",
       "name": "{{user.full_name}}"
     }
     ```
     Without `email` and `name`, accounts are created with an empty email and notifications
     have nobody to reach.

2. **Environment**
   ```bash
   cp .env.example .env
   # fill in the Clerk values, then generate each secret with: openssl rand -hex 32
   ```

3. **Start the backend services**
   ```bash
   docker compose up -d convex-backend convex-dashboard n8n
   docker compose exec convex-backend ./generate_admin_key.sh
   ```
   Paste the printed key into `.env` as `CONVEX_SELF_HOSTED_ADMIN_KEY`.

4. **Build the app image and push secrets into Convex**
   ```bash
   docker compose build
   ./scripts/set-convex-env.sh
   ```

5. **Start Convex sync, then the web app**
   ```bash
   docker compose up -d convex-dev     # deploys convex/ and generates convex/_generated
   docker compose logs -f convex-dev   # wait for "Convex functions ready"
   docker compose up -d web
   ```

6. **Load the n8n workflows**
   - Open http://localhost:5678 once and create the n8n owner account.
   - Then run:
     ```bash
     ./scripts/n8n-bootstrap.sh
     ```
   It creates the `LendLoop Convex API` credential from `.env` (the token is piped in and never
   written to the repo), imports the three workflows, and activates them. If your n8n version has
   no `update:workflow` command, switch each LendLoop workflow to **Active** in the UI.

| What | URL |
| --- | --- |
| App | http://localhost:3000 |
| Convex dashboard | http://localhost:6791 (log in with the admin key) |
| n8n | http://localhost:5678 |

### Make yourself an admin

Roles are never set from the client. Sign in once, then in the Convex dashboard open the `users`
table and change your row's `role` from `user` to `admin`. Reload the app and an **Admin** tab
appears.

### Useful commands

```bash
npm run typecheck          # TypeScript, UI
npm run test:automation    # 26 offline checks of the n8n logic and workflow JSON
./scripts/send-test-webhook.sh [--tamper|--stale]   # signed test event straight to n8n
```

## Troubleshooting sign-in

Symptom: `/app` says "Signed in, but the backend didn't accept your session", or the `users`
table stays empty after you sign in. The browser is signed in with Clerk, but Convex does not
trust Clerk's token yet.

1. In the Clerk dashboard, open the Convex integration and click **Activate Convex integration**.
   It shows your **Frontend API URL**, for example `https://your-name-1234.clerk.accounts.dev`.
   This is the domain Clerk generated for your instance, which is not the same as your app name.
   A browser console error such as `No JWT template exists with name: convex` (a 404 from Clerk)
   means the integration is not active yet. After activating, **sign out and sign in again** so you
   get a new token, then check its claims in the browser console:
   ```js
   const t = await window.Clerk.session.getToken();
   const p = JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
   console.log({ iss: p.iss, aud: p.aud, email: p.email, name: p.name });
   ```
   Expect `aud` to be `"convex"`, `iss` to equal `CLERK_JWT_ISSUER_DOMAIN`, and `email` and `name`
   to be filled in.
2. Put exactly that URL in `.env` as `CLERK_JWT_ISSUER_DOMAIN` (`https://`, no trailing slash,
   no quotes). To confirm it, open `<that URL>/.well-known/openid-configuration` in a browser and
   check the `issuer` value matches.
3. Push it to Convex and redeploy:
   ```bash
   ./scripts/set-convex-env.sh
   docker compose run --rm --no-deps convex-dev npx convex env list   # should list the issuer
   docker compose restart convex-dev
   ```
4. Sign out and back in, then check the `users` table in the Convex dashboard.

If sign-in says **"This app uses an outdated version of Clerk"**, your Clerk instance requires the
Core 3 SDK. This project uses `@clerk/nextjs` 7.x. If you have an older copy, set
`"@clerk/nextjs": "^7.15.1"` in `package.json`, then run `docker compose up -d`; the `deps` service
reinstalls packages into the `node_modules` volume.

Changing the Clerk keys in `.env` needs `docker compose up -d web` (a plain `restart` does not
re-read `.env`). Never use `docker compose down -v`: it deletes the Convex and n8n data.

## Environment variables

Copy `.env.example` to `.env` (git-ignored). Generate every secret with `openssl rand -hex 32`.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | web | Clerk frontend key (public by design) |
| `CLERK_SECRET_KEY` | web | Clerk server key |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Issuer Convex trusts when verifying sign-in tokens |
| `CONVEX_INSTANCE_SECRET` | convex-backend | Secret of the self-hosted instance (admin key derives from it) |
| `CONVEX_SELF_HOSTED_ADMIN_KEY` | convex-dev | Lets `convex dev` deploy functions |
| `N8N_VERSION` | compose | n8n image tag (pin an exact version) |
| `N8N_ENCRYPTION_KEY` | n8n | Encrypts credentials stored by n8n |
| `TZ` | n8n | Timezone of the daily schedule |
| `WEBHOOK_HMAC_SECRET` | Convex and n8n | Signs (Convex) and verifies (n8n) webhook payloads |
| `AUTOMATION_API_TOKEN` | Convex and n8n | Bearer token for n8n's calls to Convex; stored as an n8n credential |
| `N8N_WEBHOOK_URL` | Convex | Where signed events are sent |

`scripts/set-convex-env.sh` copies the Convex-side values into the Convex deployment. Values the
compose file sets itself (not in `.env`): `NEXT_PUBLIC_CONVEX_URL`, `CONVEX_SITE_URL`,
`EXECUTIONS_DATA_PRUNE`, `EXECUTIONS_DATA_MAX_AGE`, `N8N_BLOCK_ENV_ACCESS_IN_NODE`.


## Architecture

```mermaid
flowchart LR
  B["Browser: Next.js + Clerk"] -- "queries and mutations (Clerk JWT)" --> C[("Convex")]
  C -- "signed webhook (HMAC-SHA256)" --> N["n8n"]
  N -- "Bearer token, HTTP endpoints" --> C
```


- **Next.js** renders the UI and holds the Clerk session. It never talks to n8n.
- **Convex** is the only place data lives and rules are enforced. Every function checks the
  caller itself, so calling the API directly gets the same result as using the UI.
- **n8n** only delivers messages. It holds no business rules and no user data beyond the
  minimal event it is handed.

### Data model

| Table | Holds |
| --- | --- |
| `users` | Clerk id, name, email, `role` (`user` or `admin`), `trustedLender` |
| `tools` | owner, name, category, condition, description; soft-deleted via `removedAt` and `removedBy` |
| `requests` | tool, borrower, owner (copied from the tool), date range, optional message, status, `decidedAt` |
| `loans` | created on approval: tool, borrower, lender, dates, `active` or `returned` |
| `automationEvents` | one row per notification, reminder or workflow failure, keyed by a unique idempotency key |

### Request lifecycle and rules

- A request starts `pending`, then becomes `approved` (a loan is created), `declined`, or
  `cancelled` (by the borrower, or because the listing was removed).
- A request is rejected if it overlaps an unreturned loan on that tool. Ranges are inclusive on
  both ends, and an overdue loan keeps blocking the tool through today.
- Approval re-checks the overlap in the same transaction that creates the loan, so two racing
  approvals cannot both succeed.
- Rules also reject own-tool requests, past start dates, end before start, loans over 30 days,
  and a duplicate pending request from the same borrower for overlapping dates.
- Removing a listing is a soft delete. Owners are blocked while a loan is active; admins are not.
  Pending requests on the tool are cancelled and the borrowers are notified.

## Authorization

All checks live in the Convex functions (`convex/lib/auth.ts`), not the UI.

| Action | Who |
| --- | --- |
| See public shelf (name and category) | Anyone |
| List, browse, request to borrow | Signed-in users |
| Edit a listing | Its owner only (admins cannot edit) |
| Delete a listing | Its owner, or an admin |
| Approve, decline, mark returned | The tool's owner only |
| Cancel a request | The borrower only |
| View all loans, set Trusted Lender, see automation activity | Admins only |

Ownership is always derived from the verified identity or from stored records, never from an id
the client sends. Role and Trusted Lender cannot be set through any user-facing function.

## Automation (n8n)

```
Convex mutation --(scheduler)--> notifications.deliver --signed POST--> n8n  "request notification"
                                        ^ records outcome                     verify, build message, deliver (mock log)

n8n  "overdue reminders" (daily 09:00)
   GET  /automation/overdue-loans  --> Convex (Bearer token)   loans not yet reminded today
   deliver reminder (mock log)
   POST /automation/events         --> Convex (Bearer token)   idempotent write-back

n8n  "error handler" (runs when either workflow fails)
   POST /automation/events         --> Convex                  failure shows up in Admin > Automation activity
```

### 1. Request notification (Convex to n8n)

Every request mutation calls `emitRequestEvent` (`convex/lib/events.ts`), which schedules
`notifications.deliver` inside the same transaction. Convex decides **who** to notify: the owner
on a new request or a borrower cancel; the borrower on approve, decline, or listing removal.

| Header | Value |
| --- | --- |
| `X-LendLoop-Timestamp` | milliseconds since epoch |
| `X-LendLoop-Signature` | `v1=` + hex HMAC-SHA256 of `<timestamp>.<raw JSON body>`, keyed with `WEBHOOK_HMAC_SECRET` |

n8n recomputes the HMAC (Crypto node), compares in constant time, rejects any timestamp more
than 5 minutes from now (replay window), and rejects a payload with the wrong shape. A rejected
call gets `401` and never reaches delivery.

Reliability: network errors, timeouts, `429` and `5xx` are retried with backoff (10 s, 1 min,
5 min; 4 attempts). Each attempt carries a fresh timestamp and signature. A `4xx` is not retried.
Convex records the final outcome itself, and n8n remembers recent event ids, so a retry after a
timeout does not notify twice.

### 2. Overdue reminders (n8n to Convex)

A daily schedule (or the **Run now** trigger) calls `GET /automation/overdue-loans`. Convex
returns only loans that are overdue and not yet reminded today, each with a server-made key
`overdue:<loanId>:<date>` and just the fields a reminder needs. After delivery, n8n calls
`POST /automation/events` with that key and the outcome.

Idempotency: the key is unique. A repeat write-back is a no-op, a success is never overwritten,
and an earlier `failed` is updated in place. A retried run neither duplicates the record nor
re-sends the reminder. The loan screens show "Reminder sent 2 days ago".

Delivery is a **logged mock** (masked address in the log, full message in the n8n execution). To
send for real, add a Send Email, Slack or Discord node after the mock node and have it report
`sent`.

### 3. Error workflow

Both workflows name `LendLoop: error handler` as their error workflow. It reports the workflow,
the last node and a truncated message to Convex, where it appears in **Admin > Automation
activity**. It is also visible in n8n's own execution list.

### Endpoints

Both `/automation/*` endpoints (served on the Convex site URL, port 3211 locally) require
`Authorization: Bearer <AUTOMATION_API_TOKEN>`, compared in constant time. n8n can only report
two kinds of events (`overdue_reminder`, `workflow_error`), the key must match the exact expected
shape, and the loan must exist. `request_notification` events can only be written by Convex.

### Trying it

```bash
npm run test:automation                  # offline checks
./scripts/send-test-webhook.sh           # signed event straight to n8n: 200 mock_logged
./scripts/send-test-webhook.sh --tamper  # 401
./scripts/send-test-webhook.sh --stale   # 401
```

End to end: with two accounts, request a tool, approve it as the owner, and watch **Admin >
Automation activity**. For reminders, approve a loan, set that loan's `endDate` to a past date
in the Convex dashboard, then click **Run now (manual)** on the overdue workflow in n8n.

## Security decisions

| Decision | Reason |
| --- | --- |
| Authorization is enforced inside every Convex function | The UI is only a convenience; a direct API call gets the same checks |
| Identity comes from the Clerk JWT that Convex verifies | No user id or role is ever accepted from the client |
| Roles are changed only in the Convex dashboard | No code path lets a user promote themselves |
| `listPublic` returns only id, name, category | The public page cannot leak owner data, because the query never reads it |
| Input is validated server-side (lengths, category allow-list, date rules) | Client validation is bypassable |
| Overlap check and write share one transaction | Prevents double booking under concurrency |
| Webhooks carry an HMAC over `timestamp.body`, with a 5-minute window | Detects tampering and limits replay |
| Signature comparison is constant-time | Avoids leaking how much of a guess was right |
| Rejected webhooks get a bare `401` | Does not reveal why a signature failed |
| Automation endpoints need a bearer token and accept only two event kinds with strict keys | A leaked token cannot write arbitrary records |
| Secrets live in `.env` (git-ignored), Convex env, and n8n env or credentials | Nothing sensitive is in code or exported workflows |
| The bootstrap script pipes the credential into n8n | The token is never written to a file in the repo |
| `web` and `convex-dev` receive only the variables they need | n8n secrets never reach the app container |
| Expected errors are `{ code, message }`; anything else is a generic message | Internals do not leak to the browser |
| `npm run test:automation` scans workflow JSON for secrets | Catches a leak before commit |

Trade-offs to know about:

- `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` lets expressions read the HMAC secret from the n8n
  environment. Anyone who can edit workflows in n8n can therefore read it. Keep the n8n editor
  private and limit who has an account.
- Within the 5-minute window an identical signed request can be sent again. n8n ignores an event
  id it already delivered, but that memory is per n8n instance and holds the last 500 ids.
- Admins can see neighbors' emails (needed to tell two people with the same name apart).

## Data minimization

What leaves Convex:

| Destination | Fields | Deliberately not sent |
| --- | --- | --- |
| n8n, on a request event | event id, request id, status, tool name, dates, recipient role, recipient name and email, other party's name | user ids, borrower message, tool description, anyone else's email |
| n8n, overdue fetch | loan id, idempotency key, tool name, borrower name and email, due date, days overdue | lender details, request message, user ids |
| Browser, public page | tool id, name, category | owner, condition, description, availability dates |
| Browser, signed in | owner display name and Trusted flag, never email | emails of other users (admins excepted) |

What n8n keeps: execution records contain names and emails, so they are pruned after 72 hours
(`EXECUTIONS_DATA_MAX_AGE`). Mock logs mask the address. Static data holds event ids only. Error
reports are truncated and carry no item data.

What the app stores: name and email copied from the Clerk token. No phone, address or password.

## Known limitations

- "Today" and all dates are UTC days. A user close to midnight in another timezone may be told
  a start date is in the past.
- Lists are capped (200 tools, 100 requests, 200 loans or users, 30 automation events, 500
  overdue loans per run) and not paginated.
- Delivery is a logged mock. Swapping in real email or chat is one node.
- Reminders are at-least-once: if n8n delivers but cannot write the result back after its
  retries, the next run can send again.
- There is no rate limiting on mutations.
- Convex functions have no automated tests yet; only the n8n layer is covered by
  `npm run test:automation`.
- Deleting a Clerk account does not remove the matching `users` row.
- Tools have no photos and there is no pickup-location feature; the data model stores neither.

For what to change before running this for real, see [docs/production-notes.md](docs/production-notes.md).

## Project layout

```
app/            Next.js routes: / (public) and /app (signed-in)
components/     UI: Shell (sidebar and tab bar), Overview, Browse, RequestSheet, ToolSheet, DateRangePicker,
                MyListings, MyRequests, Incoming, Admin, shared pieces in ui.tsx
convex/         Backend: schema, auth helpers, tools, requests, admin, notifications, automation, http
convex/lib/     Shared helpers: auth guards, dates, conflict check, HMAC, event recording, errors
n8n/workflows/  Exported workflows: request notification, overdue reminders, error handler
scripts/        set-convex-env.sh, n8n-bootstrap.sh, send-test-webhook.sh, test-automation.mjs
docs/           production-notes.md, screenshots/
```
