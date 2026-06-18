import { useEffect, useMemo, useRef, useState } from 'react'
import type * as MapboxGL from 'mapbox-gl'
import { createMap } from './map'
import {
  buildTileUrl,
  buildRasterTileUrl,
  fetchBackendResponse,
  getStudioEntryParams,
  orderVectorRelations,
  orderRasterRelations,
} from './dataLoader'
import { buildAllLayers } from './style/layers'
import { PanelContainer } from './panel/PanelContainer'
import { GotoBar } from './panel/GotoBar'
import { ErrorScreen } from './panel/ErrorScreen'
import { mountFpsHud } from './panel/FpsHud'
import type { StoryDetails, VectorAssetRelation } from './types'
import './App.css'

// Perf test knob: multiplies the generated vector layer count (shared source).
// Set to 1 for normal rendering, raise to 2/5/10/20 to stress layer count.
const LAYER_MULTIPLIER = 1;

function App() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapboxGL.Map | null>(null)
  const [story, setStory] = useState<StoryDetails | null>(null)
  const [map, setMap] = useState<MapboxGL.Map | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const orderedRelations = useMemo(
    () =>
      story
        ? orderVectorRelations(story.vector_asset_relation, story.sorted_vector_relation_ids)
        : [],
    [story],
  )

  const orderedRaster = useMemo(
    () =>
      story
        ? orderRasterRelations(story.raster_asset_relation, story.sorted_raster_relation_ids)
        : [],
    [story],
  )

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    let cancelled = false
    let refreshTimer: ReturnType<typeof setTimeout> | null = null
    const REFRESH_LEAD_SEC = 60

    const scheduleRefresh = (
      params: ReturnType<typeof getStudioEntryParams>,
      relations: VectorAssetRelation[],
      expireSec: number,
    ) => {
      if (refreshTimer) clearTimeout(refreshTimer)
      const delayMs = Math.max(10, expireSec - REFRESH_LEAD_SEC) * 1000
      refreshTimer = setTimeout(async () => {
        if (cancelled) return
        try {
          const next = await fetchBackendResponse(params)
          if (cancelled) return
          const m = mapRef.current
          if (!m) return
          for (const rel of relations) {
            const src = m.getSource(String(rel.layer_id)) as
              | (MapboxGL.VectorSource & { setTiles?: (urls: string[]) => void })
              | undefined
            src?.setTiles?.([buildTileUrl(rel, next.jwt_token)])
          }
          scheduleRefresh(params, relations, next.temp_token_expire_sec)
        } catch (e) {
          console.error('[token refresh failed]', e)
          // 失败不重排,等用户刷新页面或下一次 effect
        }
      }, delayMs)
    }

    ;(async () => {
      try {
        const params = getStudioEntryParams()
        if (!params.studioSid || !params.accessToken) {
          throw new Error('Missing studio_sid or access_token')
        }

        const resp = await fetchBackendResponse(params)
        if (cancelled || !mapContainerRef.current) return

        const story = resp.story_details
        setStory(story)
        const m = createMap(mapContainerRef.current, story)
        mapRef.current = m
        setMap(m)
        mountFpsHud()

        const ordered = orderVectorRelations(
          story.vector_asset_relation,
          story.sorted_vector_relation_ids,
        )

        m.on('load', () => {
          // Raster layers first (below vector)
          const orderedRaster = orderRasterRelations(
            story.raster_asset_relation,
            story.sorted_raster_relation_ids,
          )
          for (const rel of orderedRaster) {
            const rasterUrl = buildRasterTileUrl(rel, resp.jwt_token)
            const srcId = `raster_${rel.relation_id}`
            m.addSource(srcId, {
              type: 'raster',
              tiles: [rasterUrl],
              tileSize: 256,
              ...(rel.style_config?.minzoom != null && { minzoom: rel.style_config.minzoom }),
              ...(rel.style_config?.maxzoom != null && { maxzoom: rel.style_config.maxzoom }),
            })
            m.addLayer({
              id: srcId,
              type: 'raster',
              source: srcId,
              paint: {
                'raster-opacity': rel.style_config?.opacity ?? 1,
              },
              layout: { visibility: rel.is_show ? 'visible' : 'none' },
            })
          }

          // Vector sources + layers (above raster)
          for (const rel of ordered) {
            const tileUrl = buildTileUrl(rel, resp.jwt_token)
            const mvt = rel.resource_info?.mvt
            m.addSource(String(rel.layer_id), {
              type: 'vector',
              tiles: [tileUrl],
              ...(mvt?.zoom_min != null && { minzoom: mvt.zoom_min }),
              ...(mvt?.zoom_max != null && { maxzoom: mvt.zoom_max }),
            })
          }

          const builtLayers = buildAllLayers(ordered, LAYER_MULTIPLIER)
          const addStart = performance.now()
          for (const layer of builtLayers) {
            m.addLayer(layer)
          }
          const addMs = performance.now() - addStart
          ;(window as unknown as { map: MapboxGL.Map }).map = m
          const style = m.getStyle()
          console.log('[map.sources]', style.sources)
          console.log(
            '[perf] multiplier=%d  layers=%d  addLayer=%sms',
            LAYER_MULTIPLIER,
            builtLayers.length,
            addMs.toFixed(1),
          )
          const idleStart = performance.now()
          m.once('idle', () => {
            console.log('[perf] load→idle=%sms', (performance.now() - idleStart).toFixed(1))
          })
          console.log(
            '[map.layers]',
            (style.layers ?? []).map((l) => ({
              id: l.id,
              type: l.type,
              source: 'source' in l ? l.source : undefined,
              sourceLayer: 'source-layer' in l ? l['source-layer'] : undefined,
              filter: 'filter' in l ? l.filter : undefined,
              paint: 'paint' in l ? l.paint : undefined,
            })),
          )
          setMapReady(true)
        })

        scheduleRefresh(params, ordered, resp.temp_token_expire_sec)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      cancelled = true
      if (refreshTimer) clearTimeout(refreshTimer)
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  return (
    <>
      <div ref={mapContainerRef} id="map" />
      <div id="layer-panel">
        {mapReady && story && map ? (
          <PanelContainer
            map={map}
            vectorRelations={orderedRelations}
            rasterRelations={orderedRaster}
          />
        ) : null}
      </div>
      {mapReady && map ? <GotoBar map={map} /> : null}
      {error ? <ErrorScreen error={error} onRetry={() => window.location.reload()} /> : null}
    </>
  )
}

export default App
