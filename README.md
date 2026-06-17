# map-viewer

A web-based interactive map viewer for rendering Studio "story" maps. It authenticates against a backend, loads a story's vector and raster layers, and renders them on a [Mapbox GL JS](https://docs.mapbox.com/mapbox-gl-js/) map with layer-visibility controls and a coordinate go-to bar.

Built with React 19, TypeScript, and Vite.

## Features

- **Story-driven rendering** — fetches story details (center, zoom limits, layer relations) from the backend and builds the map automatically.
- **Vector + raster layers** — renders MVT vector tiles (polygon / linestring / point) and raster tile sources, ordered to match the story's configured stacking.
- **Legend-based styling** — applies per-category color, width, radius, and opacity from each layer's legend definitions.
- **Layer panel** — toggle visibility of individual vector and raster layers from a side panel.
- **Go-to bar** — jump the map to a specific coordinate.
- **Automatic token refresh** — the temporary auth token used for tile requests is refreshed before it expires, so tiles keep loading during long sessions.

## Tech stack

| Area       | Choice                          |
| ---------- | ------------------------------- |
| Framework  | React 19                        |
| Language   | TypeScript                      |
| Build tool | Vite 8                          |
| Map engine | Mapbox GL JS 2.1.1 (loaded via CDN in `index.html`) |
| UI         | Ant Design (antd 6)             |
| Linting    | ESLint + typescript-eslint      |

## Prerequisites

- Node.js 18+ (Vite 8 / TypeScript 6 toolchain)
- npm

## Getting started

Install dependencies:

```bash
npm install
```

Start the dev server:

```bash
npm run dev
```

Then open the URL printed by Vite (default `http://localhost:5173`).

## Configuration

The app reads configuration from Vite environment files. Create a `.env.development` for local development:

```bash
# Backend API base URL ("" = same origin, useful with a dev proxy)
VITE_API_BASE=

# Studio story entry params (used for local development)
VITE_STUDIO_SID=your-story-id
VITE_STUDIO_ACCESS_TOKEN=your-access-token
```

> **Note:** `.env.development` is git-ignored because it can contain access tokens. Do not commit real credentials.

At runtime the app also accepts the story id and access token from the URL query string:

```
?story_id=<story-id>&studio_demo_access_token=<access-token>
```

## Available scripts

| Command           | Description                                   |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Start the Vite dev server with HMR            |
| `npm run build`   | Type-check (`tsc -b`) and build for production |
| `npm run preview` | Preview the production build locally          |
| `npm run lint`    | Run ESLint over the project                   |

## Project structure

```
src/
  main.tsx              App entry point
  App.tsx               Map lifecycle, data loading, token refresh
  map.ts                Mapbox map creation and controls
  dataLoader.ts         Backend auth, tile URL building, layer ordering
  types.ts              Shared TypeScript types for the backend response
  style/
    layers.ts           Builds Mapbox layer definitions from legends
  panel/
    PanelContainer.tsx  Vector/raster panel switcher
    LayerPanel.tsx      Vector layer visibility controls
    RasterPanel.tsx     Raster layer visibility controls
    GotoBar.tsx         Jump-to-coordinate bar
    ErrorScreen.tsx     Error display
    visibility.ts       Layer visibility helpers
```

## How it works

1. On load, `App.tsx` reads the story id and access token (from env or URL), then calls the backend auth endpoint to obtain story details and a temporary JWT.
2. `createMap` initializes a Mapbox map centered on the story with its zoom limits.
3. Raster sources/layers are added first (rendered below), then vector sources and their legend-derived layers are stacked on top in the story's configured order.
4. A timer refreshes the temporary token shortly before it expires and re-applies the new token to existing tile sources.

## Build

```bash
npm run build
```

The static output is written to `dist/` and can be served by any static file host.
