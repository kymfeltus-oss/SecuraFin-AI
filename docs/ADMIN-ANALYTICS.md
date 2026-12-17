# SecuraFin-AI admin analytics

The private dashboard is available at `/admin/analytics`. It uses the existing PostgreSQL runtime connection and a signed, HTTP-only session cookie.

## Required environment variables

Set these in the deployment environment. Do not commit them:

```text
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=use-a-long-unique-password
ADMIN_SESSION_SECRET=at-least-32-random-characters
# Only needed when the login page and API are on different public origins.
ADMIN_ALLOWED_ORIGINS=https://your-frontend.example.com
```

The login route also understands reverse-proxy `x-forwarded-host` and `x-forwarded-proto` headers, so the normal same-origin deployment does not need `ADMIN_ALLOWED_ORIGINS`.

For production, `ADMIN_PASSWORD_HASH` may be used instead of `ADMIN_PASSWORD`. Generate a scrypt value with a trusted password manager or password-generation utility and set it in the deployment environment.

## Database migration

Apply the normal migrations with the operator connection:

```text
npm run db:migrate
```

Migration `005_site_analytics.sql` creates the insert/select-only analytics event table for the application role. The collector intentionally does not store IP addresses, form contents, API keys, request bodies or raw user-agent strings.

## Tracked activity

The dashboard records page views and selected product interactions such as opening the API contract, watching the demo, running the protected-change interaction, copying the example, selecting a control-plane layer and submitting the early-access form. It displays approximate country/region/city metadata when the deployment provider supplies it; it does not store IP addresses. Visitors can opt out through the browser's Do Not Track setting.
