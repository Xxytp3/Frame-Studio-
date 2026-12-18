# Frame Studio

Offline-first photography frame and collage editor for Android (and the web), built with **React + TypeScript + Vite + Tailwind CSS + Capacitor**.
It is inspired by Frame Elf and MetaCam: pick a photo, read its EXIF, apply a parametric frame template, tune it, and export a high-resolution image. No account, no server, no uploads.

## Features

- **Frame workspace** (single photo EXIF editor)
  - Photo picker plus a built-in sample photo with mock EXIF (generated locally on canvas).
  - Category pills: `All`, `My Templates`, `Classic EXIF`, `Camera & Film`, `Magazine`, `Colorwalk`, `Minimalist`.
  - Interactive HTML5 canvas preview with pinch / wheel zoom, drag pan and double-tap reset.
  - Bottom sheet with five tabs: `Templates`, `Layout`, `Style & Color`, `EXIF & Text`, `Logo`.
  - Working controls for padding, corner radius, aspect ratio, background mode (solid, gradient, blur, glass, 5-swatch Colorwalk bar), blur strength, dim, typography, logo placement/text/image, and per-field EXIF overrides.
  - High-resolution export: **2K** (2048 px long side), **4K** (4096 px long side) and **4:5 Social** (1080 × 1350), as JPEG or PNG.
- **Collage workspace**
  - Grids for `2`, `3`, `4`, `6`, `9` photos and a `35mm Film Strip` (sprockets and edge markings).
  - Per-cell photo slots with thumbnails, a clear button and a sample auto-fill.
  - Outer spacing, inner gap, corner radius, background color, frame ratio and a unified EXIF footer bar with title/tags overrides.
- **My Studio**
  - Saved templates stored on device with `@capacitor/preferences`.
  - Apply, delete, export one template as JSON, or export all templates as a `.zip` (JSZip).
  - Persistent export defaults (size + format) and app info.
- **Export delivery**
  - Web: downloads the file.
  - Android: writes to the app cache with `@capacitor/filesystem` and opens the system share sheet with `@capacitor/share`.

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 18, TypeScript, lucide-react icons |
| Build | Vite 5, Tailwind CSS 3 |
| EXIF | `exifr` (camera, lens, exposure, date, GPS) |
| Palette | `colorthief` (five dominant colors) |
| Packaging | `jszip` (template backup) |
| Native | Capacitor 6 (`core`, `cli`, `android`, `filesystem`, `share`, `preferences`) |

## Project structure

```
.
├── .github/workflows/build-apk.yml   # CI: build web app + debug APK, upload artifact
├── capacitor.config.ts               # appId com.omphavisuals.framestudio, webDir dist
├── index.html
├── tailwind.config.js                # OLED darkroom colors (#0B0B0D, #141417, #242429, #F5F5F7, amber)
├── vite.config.ts
└── src
    ├── App.tsx                       # Shell: top bar, export menu, workspaces, bottom tab bar, toast
    ├── main.tsx
    ├── index.css
    ├── types
    │   ├── template.ts               # FrameTemplate JSON schema + options
    │   ├── photo.ts                  # PhotoAsset, ExifInfo, ExifOverrides
    │   └── collage.ts                # CollageOptions, grid definitions
    ├── data
    │   └── presets.ts                # 6 starter templates + category filters
    ├── lib
    │   ├── exif.ts                   # exifr wrapper, formatting, override merge
    │   ├── palette.ts                # ColorThief wrapper
    │   ├── sample.ts                 # local placeholder landscape + mock EXIF
    │   ├── images.ts                 # image cache, file -> data URL
    │   ├── storage.ts                # Capacitor Preferences (saved templates, settings)
    │   ├── export.ts                 # export sizes, canvas export, web download / Android share
    │   ├── backup.ts                 # JSON / ZIP template export
    │   └── render
    │       ├── utils.ts              # fonts, rounded rects, text fitting, cover draw, blur
    │       ├── frame.ts              # parametric frame renderer
    │       └── collage.ts            # grid + film strip renderer
    └── components
        ├── BottomTabBar.tsx          # fixed Frame / Collage / My Studio tabs
        ├── FrameWorkspace.tsx
        ├── CollageWorkspace.tsx
        ├── StudioWorkspace.tsx
        ├── ZoomCanvas.tsx            # HTML5 canvas stage with zoom / pan / pinch
        └── ui.tsx                    # sliders, toggles, segmented controls, color rows
```

## Starter templates

| Template | Category | Highlights |
| --- | --- | --- |
| Classic Bottom Bar | Classic EXIF | White border, original ratio, camera data bar with divider |
| Film Recipe Card | Camera & Film | Cream card, mono type, label header, tall EXIF card |
| Magazine Cover | Magazine | Serif masthead above the photo, overlay caption card |
| Colorwalk 5-Swatch | Colorwalk | Off-white card with a five-color palette bar pulled from the photo |
| Blurred Glass Card | Minimalist | Blurred photo backdrop with a frosted overlay card |
| Museum Mat | Minimalist | Wide gallery mat, small archival caption bar |

### Template schema (`src/types/template.ts`)

A `FrameTemplate` is plain JSON. The renderer (`src/lib/render/frame.ts`) reads only this data, so you can add templates without touching the drawing code.

```ts
interface FrameTemplate {
  id: string;
  name: string;
  description: string;
  category: 'Classic EXIF' | 'Camera & Film' | 'Magazine' | 'Colorwalk' | 'Minimalist';
  builtIn?: boolean;
  createdAt?: number;
  layout: {
    aspectRatio: 'original' | '4:5' | '1:1' | '3:2' | '2:3' | '16:9' | '9:16' | '3:4';
    padding: number;       // fraction of frame width
    cornerRadius: number;  // fraction of frame width
  };
  backdrop: {
    mode: 'solid' | 'gradient' | 'blur' | 'glass' | 'swatches';
    color: string;
    colorSecondary: string;
    blurAmount: number;    // 0 - 100
    dim: number;           // 0 - 0.8
    swatches: string[];    // exactly 5 hex colors
    swatchHeight: number;  // fraction of frame width
  };
  typography: {
    font: 'sans' | 'serif' | 'mono' | 'condensed';
    accent: string;
    textColor: string;
    mutedColor: string;
    uppercase: boolean;
    letterSpacing: number; // em
  };
  logo: {
    placement: 'none' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'bottom-center';
    text: string;
    imageDataUrl: string | null;
    size: number;          // fraction of frame width
    opacity: number;       // 0 - 1
    color: string;
    badge: boolean;        // amber dot before the text
  };
  exifBar: {
    enabled: boolean;
    layout: 'bar' | 'card' | 'overlay' | 'none';
    tags: { key: ExifFieldKey; enabled: boolean; label?: string }[];
    title: string;
    showTitle: boolean;
    showDivider: boolean;
    background: string;    // 'transparent' or a CSS color
    foreground: string;
  };
  header: {
    enabled: boolean;
    text: string;          // supports {title}, {camera}, {lens}
    style: 'masthead' | 'label';
    color: string;
  };
}
```

All sizes scale from the frame width, so the same template renders correctly at preview size, 2K and 4K.

### Adding a new starter template

1. Add a `FrameTemplate` object to `STARTER_TEMPLATES` in `src/data/presets.ts`.
2. That is all. It appears in the Templates tab and in its category pill, and can be tuned and saved from the app.

## Local development

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5173
npm run build      # type-check (tsc --noEmit) + production build to dist/
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript only
```

Requirements: Node.js 18+ (Node 20 recommended).

## Android build with Capacitor

The first time, Capacitor generates the `android/` folder, so it is not committed until you run this:

```bash
npm run build
npx cap add android     # first time only
npx cap sync android    # copy dist/ and plugins into the Android project
npx cap open android    # optional: open Android Studio
```

To build a debug APK locally you need Java 17 and the Android SDK:

```bash
cd android
./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## Cloud APK workflow (GitHub Actions)

`.github/workflows/build-apk.yml` runs on every push to `main` (and on manual dispatch):

1. Installs Node 20 and runs `npm install` (`npm ci` when a lock file exists).
2. Runs `npm run build`.
3. Installs Java 17 and the Android SDK.
4. Creates the Android project if `android/` is missing (`npx cap add android`), then runs `npx cap sync android`.
5. Adds media permissions to `android/app/src/main/AndroidManifest.xml`:
   - `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO` (Android 13+)
   - `READ_EXTERNAL_STORAGE` (maxSdkVersion 32)
   - `WRITE_EXTERNAL_STORAGE` (maxSdkVersion 29)
6. Sets `versionCode` to the workflow run number (`github.run_number`) and `versionName` to `1.0.<run_number>` in `android/app/build.gradle`.
7. Builds with `./gradlew assembleDebug`.
8. Uploads `android/app/build/outputs/apk/debug/app-debug.apk` as the artifact **`app-debug-apk`**.

To download a build: GitHub → repository → **Actions** → latest **Build Android APK** run → **Artifacts** → `app-debug-apk`.

Notes:

- The APK is a debug build, signed with the debug key. It is fine for testing on your own device; create a release keystore before distributing.
- `android/` is in `.gitignore`, so CI regenerates it on each run. To keep native customizations, remove `android/` from `.gitignore` and commit the folder after your first `npx cap add android`; the workflow then syncs and builds your committed project.
- Push to `main` or run the workflow manually (`workflow_dispatch`) to trigger a build.

## Privacy

All photo decoding, EXIF parsing, palette extraction and rendering happen on the device. The app makes no network requests. Saved templates and settings stay in Capacitor Preferences on the device.
