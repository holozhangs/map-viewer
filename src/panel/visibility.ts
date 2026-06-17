import type * as MapboxGL from 'mapbox-gl'
import type { VectorAssetRelation } from '../types'
import { layerIdOf } from '../style/layers'

export type VisibilityMap = Record<string, Record<string, boolean>>

const OPACITY_PROPS = {
  polygon: 'fill-opacity',
  fill: 'fill-opacity',
  line: 'line-opacity',
  linestring: 'line-opacity',
  point: 'circle-opacity',
} as const

export function initVisibilityFromRelations(
  relations: VectorAssetRelation[],
): VisibilityMap {
  const out: VisibilityMap = {}
  for (const rel of relations) {
    const cates: Record<string, boolean> = {}
    for (const legend of rel.legends) {
      cates[legend.legend_name] = rel.is_show !== false
    }
    out[String(rel.layer_id)] = cates
  }
  return out
}

export function setCategoryVisibility(
  map: MapboxGL.Map,
  rel: VectorAssetRelation,
  cate: string,
  visible: boolean,
) {
  const value: 'visible' | 'none' = visible ? 'visible' : 'none'
  for (const z of rel.overlay_legends ?? []) {
    if (!z.legend_names.includes(cate)) continue
    const id = layerIdOf(rel.layer_id, z.z_val, cate)
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', value)
    }
  }
}

export function setRelationVisibility(
  map: MapboxGL.Map,
  rel: VectorAssetRelation,
  visible: boolean,
) {
  for (const legend of rel.legends) {
    setCategoryVisibility(map, rel, legend.legend_name, visible)
  }
}

export function setVectorRelationsOpacity(
  map: MapboxGL.Map,
  relations: VectorAssetRelation[],
  opacity: number,
) {
  for (const rel of relations) {
    const prop = OPACITY_PROPS[rel.geometry_type as keyof typeof OPACITY_PROPS]
    if (!prop) continue
    const baseAlpha = (rel.legends[0]?.transparency ?? 1)
    for (const z of rel.overlay_legends ?? []) {
      for (const cate of z.legend_names) {
        const id = layerIdOf(rel.layer_id, z.z_val, cate)
        if (!map.getLayer(id)) continue
        const legend = rel.legends.find((l) => l.legend_name === cate)
        const cateAlpha = legend?.transparency ?? baseAlpha
        map.setPaintProperty(id, prop, cateAlpha * opacity)
      }
    }
  }
}
