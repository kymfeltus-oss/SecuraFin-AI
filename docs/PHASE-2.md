# Phase 2 acceptance gates

1. Stop the v0.1 dev server.
2. Overlay the v0.2 package without deleting `.env.admin` or `.env.local`.
3. Run `scripts/upgrade-phase2.ps1`.
4. Confirm migration 002 applies once and `db:verify` passes.
5. Confirm unit tests report 16 pass / 0 fail.
6. Run `npm run dev` and confirm `/api/health` reports version 0.2.0.
7. Run `npm run test:integration` in a second terminal and require 1 pass / 0 fail.
8. Do not proceed to public exposure until a production build, capacity run, independent security review, monitored backup/restore and gateway-level abuse controls are completed.
