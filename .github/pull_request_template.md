## Summary

<!-- Briefly describe what this PR changes and why. -->

## Related Issue

Closes #

## Verification Checklist

- [ ] `npm test` passes (Vitest Gates 1–5)
- [ ] `cd contracts && forge test` passes (if contracts were touched)
- [ ] `cd studio && npm run build` passes with zero TypeScript / ESLint errors
- [ ] PII auto-redaction and 4-tag Capture Provenance invariants remain intact
- [ ] No secrets or `.env.local` files are included
