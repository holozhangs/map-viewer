import type * as MapboxGL from 'mapbox-gl'
import type { StoryDetails } from './types'

const mapboxgl = window.mapboxgl

export function createMap(container: HTMLElement, story: StoryDetails): MapboxGL.Map {
  const map = new mapboxgl.Map({
    container,
    style: { version: 8, sources: {}, layers: [] },
    center: [story.center.center_lng, story.center.center_lat],
    zoom: story.init_zoom,
    minZoom: story.zoom_limit.min_zoom,
    maxZoom: story.zoom_limit.max_zoom,
  })

  map.addControl(new mapboxgl.NavigationControl(), 'bottom-right')
  // scale
  const scale = new mapboxgl.ScaleControl({
    maxWidth: 100,
    unit: 'imperial',
  });
  map.addControl(scale, 'bottom-left');

  return map
}
