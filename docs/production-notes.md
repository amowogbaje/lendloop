# Running LendLoop in production

The local stack is built for development. These are the changes I would make before real
neighbors depend on it, in rough priority order.

## Hosting and secrets

- Use a Convex Cloud production deployment and a Clerk production instance. Deploy the Next.js app
  to a managed platform or a container host, with each environment's variables set there.
- Move secrets into a secret manager. Give each consumer its own token (one for each n8n
  workflow) so one leak can be revoked alone.
- Make HMAC rotation routine. The `v1=` prefix allows a `v2` later; accept both secrets during the
  switch, then retire the old one.

## n8n

- Run n8n behind TLS on its own host, with Postgres instead of SQLite, a pinned image version, and
  backups. Keep the editor private (VPN or SSO); expose only `/webhook/lendloop-request`.
- Convex Cloud must reach that webhook over the public internet, so add rate limiting at the
  proxy. The signature stays the real control.
- Replace the logged mock with a real provider (email with SPF and DKIM, or Slack), and let users
  choose how they are notified and turn it off.
- Alert on the error workflow (Slack or pager) instead of relying on someone opening the admin tab.

## Reliability

- Keep a dead-letter list for events that fail all 4 attempts, with a retry button for admins.
- Remove the at-least-once gap in reminders by writing the result back before sending, or by
  sending through a provider that accepts an idempotency key.
- Escalate overdue reminders (day 1, 3, 7) and also tell the lender.
- Paginate every capped list and review indexes against real data volumes.

## Security and privacy

- Rate-limit mutations (Convex has a rate limiter component) and add abuse reporting.
- Record admin actions (removals, Trusted Lender changes) in an audit log, and manage roles through
  an admin screen with that log instead of editing the table by hand. Require MFA for admins.
- Add security headers and a content security policy on the Next.js app.
- Handle account deletion: a Clerk webhook that anonymizes the `users` row and its history. Set a
  retention period for `automationEvents`.
- Store dates in the neighborhood's timezone instead of UTC.

## Quality

- Add `convex-test` tests for the authorization and overlap rules, and a Playwright flow for
  request, approve, return.
- Run typecheck, `test:automation` and a secret scanner (such as gitleaks) in CI, and fail the
  build if an exported workflow contains anything but references.
- Pin and update dependencies on a schedule, and log structured events with request ids so a
  notification can be traced from mutation to n8n execution.
