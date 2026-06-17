/// <reference types="vite/client" />

import type * as MapboxGL from 'mapbox-gl'

declare global {
  interface Window {
    mapboxgl: typeof MapboxGL
  }
}

export {}
