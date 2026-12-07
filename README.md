# Mealy Locker Simulator

An offline, installable PWA that visualizes a finite-state Mealy machine for a dual-credential locker. Created as a requirement for Automata and Language Theory (COSC 032) final project.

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

## Launch offline on Windows

1. While online the first time, install Node.js and run `npm ci` in the project folder.
2. Double-click `Start-Mealy-Locker-Offline.bat` to build from the local dependencies, start the local preview, and open the app in your default browser.
3. Keep the launcher window open while using the app. Close it to stop the local server.

The launcher does not need internet access after Node.js and the project dependencies are installed. To make a desktop shortcut, right-click `Start-Mealy-Locker-Offline.bat`, choose **Show more options → Create shortcut**, then move the shortcut to your desktop. If port 4178 is already in use, close the other app or set `MEALY_LOCKER_PORT` to another available port before launching.

## Android and Windows downloads

Each GitHub Release includes an Android APK, a 64-bit Windows installer, and a portable Windows executable. The APK is debug-signed so it can be installed directly; Android may ask you to allow installs from your browser or file manager. The Windows builds are unsigned, so Windows SmartScreen may show a warning.

To publish a new release, push a version tag such as `v1.0.0`. The `Build and release apps` workflow packages the Android and Windows apps and attaches the files to the release. You can also download the latest files from the repository's **Releases** page.

For Android development, install Android Studio and the Android SDK, then run `npm ci`, `npx cap add android` (once), and `npm run android:apk`. For Windows builds, run `npm ci` and `npm run desktop:build` on a Windows machine.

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
