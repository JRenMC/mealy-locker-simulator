# Mealy Locker Simulator

An offline PWA for COSC 302 that visualizes a finite-state Mealy machine for a dual-credential locker.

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

## Deploy

Upload the generated `dist/` folder to Netlify, Vercel, or GitHub Pages. This project uses a hash router and relative Vite base paths.

## Install on mobile

Open the deployed HTTPS page in Chrome or Safari, then use "Add to Home Screen". The app shell and machine logic are cached for offline use.
