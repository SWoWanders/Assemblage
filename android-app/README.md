# Android app (Assemblage)

Turns this web app into an installable Android APK using Capacitor.
Every push to `main` runs `.github/workflows/android-apk.yml`, which builds the
APK (and the Windows .exe, see `windows-app/`) on GitHub's servers and posts
them under **Releases → Latest**.

- `capacitor.config.json` — app ID, name, background colour
- `inject.html` + `native/MainActivity.java` — downloads don't work inside an
  app, so files the app saves go to Downloads/Assemblage (calendar files open in the calendar)
- `res/` — launcher icons

Signing: repo secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`
(same key as the other apps). Without them each build uses a throwaway key.

Nothing in here affects the GitHub Pages site.
