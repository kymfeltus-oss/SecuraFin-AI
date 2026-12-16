# Codex local validation — v0.3.0

Project root:

`C:\Users\kymfe\OneDrive\Desktop\API\SecuraFin-AI`

Do not modify FELTUS BASE or any other project.

## Upgrade

```powershell
cd "C:\Users\kymfe\OneDrive\Desktop\API\SecuraFin-AI"
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\upgrade-phase3.ps1
```

Expected unit result: 22 passed, 0 failed.

## Runtime

```powershell
npm run dev
```

Expected local endpoint: `http://127.0.0.1:4320`.

## Real integration gate

In another terminal:

```powershell
cd "C:\Users\kymfe\OneDrive\Desktop\API\SecuraFin-AI"
npm run test:integration
```

Do not weaken RLS, credential separation or validation logic to make a test pass. Diagnose the failure and preserve the fail-closed behavior.
