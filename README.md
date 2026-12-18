# Frames by Ompha
EXIF frame, text, ratio and collage editor. Plain HTML/CSS/JS in `www/` (no build step), wrapped with Capacitor for Android.

## Features
- 58 frame templates (Classic, Minimal, Modern, Magazine, Film, Swatch, Ticket, Fun) + build your own (My Frames)
- Import up to 10 photos, edit each separately, swipe between them
- Batch edit: copy template / ratio / style / text / info toggles / logo to all photos
- Text layers (drag to move, font, size, colour, shadow), crop ratio, canvas ratio, info toggles, brand logos
- Collage, export single or all (JPEG/PNG, 1080/2K/4K)

## Run in browser
`npm run serve`

## Build APK
Push to GitHub `main`. Action "Build APK" produces `frames-by-ompha-debug-apk` under Actions > Artifacts.

## Layout
- `www/js/templates*.js` — frame templates (add yours with `add(...)`)
- `www/js/app.js` — UI, editor, batch, builder
- `www/js/exif.js` — JPEG EXIF reader
- `www/logos/` + `www/js/logos.js` — brand logos
