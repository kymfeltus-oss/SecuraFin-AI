# Release gates — Project Intelligence Gateway v0.3.0

## Gate A — deterministic code
- [x] Phase 1 memory validation tests
- [x] Phase 2 context/search validation tests
- [x] Phase 3 agent/change-intent validation tests
- [x] Separate owner and agent credential formats

## Gate B — database upgrade
- [ ] Migration 003 applied on the local PostgreSQL 17 instance
- [ ] Runtime role verification passes with all 9 forced-RLS tables
- [ ] Existing v0.2 project and memory remain intact

## Gate C — real HTTP integration
- [ ] Agent registration + one-time agent credential issuance
- [ ] Bootstrap retrieves only authorized approved context
- [ ] Protected change without acknowledgement is blocked
- [ ] Acknowledged protected change requires review
- [ ] Stale bootstrap fingerprint is blocked
- [ ] Cross-tenant access remains denied
- [ ] Runtime role cannot read credential tables
- [ ] Revoked agent credential returns 401

## Gate D — production readiness (not yet certified)
- [ ] Independent security review
- [ ] Production capacity/load test
- [ ] Off-host recovery drill
- [ ] Persistent production secrets/credential management
- [ ] Public developer onboarding and billing
- [ ] Official MCP Streamable HTTP transport/conformance testing
