# Spectra v1.0.0 Verification

Verified in a clean dependency installation:

- Public npm registry lockfile
- `npm ci`
- `npm run typecheck`
- `npm run build`
- Renderer, extension popup and background JavaScript syntax checks
- Release workspace preparation
- 11 test files / 30 tests

Coverage includes Runner success/failure/stop, Workflow Engine, Debugger controls, Recorder compatibility, Desktop bridge, Locator Intelligence, settings persistence, backup/restore, retention, packaging metadata, onboarding and diagnostics.

Windows-specific NSIS installer and portable executable launch remain the final machine-level smoke tests.
