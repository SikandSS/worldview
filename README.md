# WORLDVIEW

Dark command-center globe built with **Next.js**, **React**, and **CesiumJS**.

## Features

- Full-screen 3D globe on black background
- HUD panels: top-left, top-right, bottom
- **Cinematic** mode: country & state borders (Natural Earth), no satellite imagery
- **GIS** mode: Cesium ion terrain & imagery (requires token)

## Setup

Requires **Node.js 22+** (`nvm use 22`).

```bash
npm install
npm run dev
```

`.env.local` is included in the repo with API keys so the app runs without extra setup. For GIS terrain, add `NEXT_PUBLIC_CESIUM_ION_TOKEN` from [Cesium ion](https://cesium.com/ion/tokens). For ACLED conflict events, set `ACLED_EMAIL` and `ACLED_PASSWORD` in `.env.local` (see `.env.example`).

Open [http://localhost:3000](http://localhost:3000).

Cesium static assets are copied to `public/cesium/` on `dev` and `build` via `scripts/copy-cesium.mjs`.

## Stack

- Next.js 16 (App Router)
- React 19 + TypeScript
- Tailwind CSS 4
- CesiumJS 1.141
