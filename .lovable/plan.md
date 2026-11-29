# No-login demo mode

## Goal
Let the app open without a sign-in screen while keeping existing private campaign data and integration credentials protected.

## User experience
- Open the app directly into a sample workspace without sign-in.
- Keep the existing campaign, lead, outreach, calendar, and settings screens usable in a clearly labeled demo state, with changes saved in this browser only.
- Disable real email sending, GoHighLevel syncing, recordings, and other external actions in demo mode; do not collect or store real integration passwords there.
- Preserve the existing authenticated live workspace as a separate path so current cloud data and credentials remain protected.

## Technical approach
- Add a browser-local demo data layer and route the no-login entry point to it; do not weaken database policies or remove server-side authentication checks.
- Keep the current authenticated routes and backend functions unchanged for live data.
- Verify entry, navigation, and representative demo edits in the running app, then check build diagnostics.
