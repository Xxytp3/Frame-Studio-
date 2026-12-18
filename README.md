# Frames by Ompha
EXIF frame + collage editor. Plain HTML/CSS/JS in `www/` (no build step), wrapped with Capacitor for Android.

## Run in browser
`npm run serve`

## Build APK
Push to GitHub `main`. Action "Build APK" produces `frames-by-ompha-debug-apk` under Actions > Artifacts.
Local: `npm install && npx cap add android && npx cap sync android`, open `android/` in Android Studio.

## Layout
- `www/js/templates.js` — 13 frame templates (add yours with `add(...)`)
- `www/js/exif.js` — JPEG EXIF reader
- `www/js/app.js` — UI (grid, editor, collage, settings)
- `www/logos/` + `www/js/logos.js` — brand logos
