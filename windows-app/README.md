# Windows app (Assemblage)

Wraps this web app in Electron as a single portable `.exe` (no installer).
Built on GitHub's Windows servers by `.github/workflows/android-apk.yml`
alongside the Android APK; both appear under **Releases → Latest**.

- `app.json` — name, background colour, website address used for online services
- `main.js` — the desktop window (F11 fullscreen, F5 reload)
- `prepare-web.js` — copies the web files in, with the same app-only tweaks as Android
- `icon.png` — app icon

Nothing in here affects the GitHub Pages site.
