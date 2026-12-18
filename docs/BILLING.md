# Live Stripe billing

This project exposes live-only, project-scoped Stripe billing. The API refuses billing operations unless `STRIPE_MODE=live`, the server key begins with `sk_live_`, the webhook secret begins with `whsec_`, and all live Price IDs are configured.

## Production configuration

Configure these as server-side Vercel Production variables:

- `STRIPE_MODE=live`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_DEVELOPER`
- `STRIPE_PRICE_PRO`
- `STRIPE_PRICE_BUSINESS`
- `STRIPE_PRICE_FOUNDING`
- `STRIPE_SUCCESS_URL`
- `STRIPE_CANCEL_URL`
- `STRIPE_PORTAL_RETURN_URL`

The publishable key may be configured as `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` only when browser Stripe.js is needed. The server never trusts it for authorization.

## API

All project billing endpoints require a project bearer key with `billing:manage`:

- `GET /api/v1/billing/plans`
- `GET /api/v1/billing/status`
- `POST /api/v1/billing/checkout` with `{ "plan": "developer|pro|business|founding", "email": "customer@example.com" }`
- `POST /api/v1/billing/portal`

Stripe sends signed events to `POST /api/billing/webhook`.

The webhook handler verifies the raw Stripe signature, records events idempotently, updates customer/subscription state, and changes project entitlements. Checkout success redirects are not treated as proof of payment.
