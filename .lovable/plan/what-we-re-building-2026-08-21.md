Add a one-time PWA install prompt to the Maryboys landing page

## What we’re building
A small, branded install banner on the landing page (`/`) that gives members a clear way to add the app to their home screen. It will appear once and remember if they dismiss it.

## Why this matters
- Android/Chrome fires a `beforeinstallprompt` event that we can capture to show our own install button.
- iOS Safari does not auto-prompt, so the banner will show short instructions: tap **Share → Add to Home Screen**.
- Once installed, or once the user taps “Not now”, the banner will not show again.

## Plan

### 1. Create a reusable PWA install prompt component
Create `src/components/InstallPrompt.tsx` that:
- Listens for the `beforeinstallprompt` browser event and stores the deferred prompt.
- Detects whether the app is already running in standalone / installed mode (`window.matchMedia('(display-mode: standalone)')` and `navigator.standalone` on iOS).
- Reads a `maryboys-install-dismissed` localStorage flag so the prompt is one-time.
- Renders a compact banner at the bottom of the landing page with:
  - Maryboys logo + “Install Maryboys” heading
  - A primary “Install app” button that triggers the deferred prompt (Android/Chrome)
  - Secondary “Share → Add to Home Screen” text for iOS
  - A “Not now” button that records the dismissal
- Uses existing design tokens and the Floodlit Turf dark theme (no hardcoded colors).

### 2. Add the prompt to the landing page
Update `src/routes/index.tsx` to render `<InstallPrompt />` inside the landing page container.

### 3. Verify the manifest still matches the installed experience
Confirm `public/manifest.webmanifest` already has the correct icons, theme colors, and `display: standalone`. No changes required unless review shows a mismatch.

## Out of scope
- No service worker / offline caching changes (this is manifest-only installability).
- No custom app-store-style splash screen.
- No changes to the existing sign-in flow or auto-redirect for logged-in users.

## Acceptance criteria
- On Android/Chrome, a user visiting `/` sees a one-time install banner with a working install button.
- On iOS Safari, the banner explains how to add to Home Screen.
- After tapping “Not now” or installing, the banner does not reappear.
- The banner never appears when the app is already launched from the home screen.
