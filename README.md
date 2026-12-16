# SecuraFin-AI Rollback to v0.3.4

This rollback restores the state before the v0.3.6 changes.

It removes the v0.3.6 changes that:
- darkened the entire homepage
- changed the hero demo CTA wiring
- changed the demo timeline to start earlier
- changed the demo purchase buttons
- added the new top-bar home link behavior

Restored baseline:
- existing homepage styling from v0.3.4
- dedicated `/demo` page
- standalone `/demo.html`
- darker demo presentation from v0.3.4
- timer clipping fix from v0.3.4

No backend, database, API, Stripe, or early-access logic is changed.
