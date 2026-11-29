# Optional no-login demo

## Goal
Keep saved campaigns and integration credentials private behind the existing sign-in, while adding a no-login demo entry point.

## User experience
- Keep the existing live workspace sign-in path.
- Add a clear demo entry from the public home page that opens a sample workspace without sign-in.
- Keep demo changes in this browser only; disable real email sending, GoHighLevel syncing, recordings, and other external actions.

## Technical approach
- Add a browser-local demo data layer and a separate public `/demo` workspace; do not weaken database policies or remove server-side authentication checks.
- Leave existing authenticated routes and backend functions unchanged.
- Verify entry, navigation, and representative demo edits in the running app, then check build diagnostics.
