# Mealy Locker Simulator

An offline, installable PWA that visualizes a finite-state Mealy machine for a dual-credential locker.

## Prerequisites

- Node.js 20 or newer
- npm

## Commands

```text
npm install
npm run dev
npm test
npm run lint
npm run build
npm run preview
npm run test:e2e
npx playwright install
```

## Deploy over HTTPS

The PWA requires HTTPS for reliable installation and offline caching.

### GitHub Pages

1. Run `npm ci && npm run build`.
2. In the repository, open **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Add a workflow that uploads `dist/` with `actions/upload-pages-artifact` and deploys it with `actions/deploy-pages`.
5. The deployed HTTPS URL is typically `https://JRenMC.github.io/mealy-locker-simulator/`.

You can also deploy the generated `dist/` folder to Netlify or Vercel. Every provider should serve the app from an HTTPS URL.

## Install on mobile

Open the deployed HTTPS page in Chrome or Safari, then use "Add to Home Screen". The app shell and machine logic are cached for offline use.
