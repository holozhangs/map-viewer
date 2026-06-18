import type * as MapboxGL from 'mapbox-gl'
import type { GeometryType, Legend, VectorAssetRelation } from '../types'

const FALLBACK_COLOR = 'rgba(128, 128, 128, 1)'

const GEOM_TO_TYPE: Record<GeometryType, 'fill' | 'line' | 'circle'> = {
  polygon: 'fill',
  linestring: 'line',
  point: 'circle',
}

export function layerIdOf(layerId: number, zVal: number, cate: string): string {
  return `${layerId}__z${zVal}__${cate}`
}

export function sourceLayerOf(layerId: number): string {
  return `vector_layer_${layerId}`
}

function buildPaint(rel: VectorAssetRelation, legend: Legend | undefined, cate: string) {
  const color = legend?.color ?? FALLBACK_COLOR
  const opacity = legend?.transparency ?? 1

  switch (rel.geometry_type) {
    case 'polygon': {
      const paint: Record<string, unknown> = {
        'fill-color': color,
        'fill-opacity': opacity,
      }
      if (cate === 'building') {
        paint['fill-outline-color'] = '#ffffff'
      }
      return paint
    }
    case 'linestring':
      return {
        'line-color': color,
        'line-width': legend?.width ?? 2,
        'line-opacity': opacity,
      }
    case 'point':
      return {
        'circle-color': color,
        'circle-radius': legend?.radius ?? 2,
        'circle-opacity': opacity,
      }
  }
}

interface LayerEntry {
  rel: VectorAssetRelation
  z_val: number
  cate: string
  // legends index 越小越在上;同 (z_val) 内排序用,数值小的代表高优先级
  legendRank: number
  // 这个 relation 在 relations 数组中的位置(越靠前=越在上),用作平局回退
  relIndex: number
}

function listEntries(relations: VectorAssetRelation[]): LayerEntry[] {
  const entries: LayerEntry[] = []
  relations.forEach((rel, relIndex) => {
    const legendIndex = new Map(rel.legends.map((l, i) => [l.legend_name, i]))
    for (const { z_val, legend_names } of rel.overlay_legends ?? []) {
      for (const cate of legend_names) {
        entries.push({
          rel,
          z_val,
          cate,
          legendRank: legendIndex.get(cate) ?? Infinity,
          relIndex,
        })
      }
    }
  })
  return entries
}

/**
 * 跨 relation 收集所有 (rel, z_val, cate),按以下规则排序后转成 Mapbox layer 数组。
 * 数组顺序 = addLayer 顺序,后 add 的覆盖先 add 的(即在上)。
 *
 * 排序键(均按"先 add → 在下"语义):
 * 1. z_val 升序:小的在下、大的在上
 * 2. 同 z_val:relations 数组靠后的 relation 先 add(在下);靠前的 relation 后 add(在上)
 * 3. 同 z_val 同 relation:legends index 大的先 add(在下),小的后 add(在上)
 */
export function buildAllLayers(
  relations: VectorAssetRelation[],
  multiplier = 1,
): MapboxGL.AnyLayer[] {
  const entries = listEntries(relations)

  entries.sort((a, b) => {
    if (a.z_val !== b.z_val) return a.z_val - b.z_val
    if (a.relIndex !== b.relIndex) return b.relIndex - a.relIndex
    return b.legendRank - a.legendRank
  })

  const copies = Math.max(1, Math.floor(multiplier))

  const layers: MapboxGL.AnyLayer[] = []
  for (const e of entries) {
    const legend = e.rel.legends.find((l) => l.legend_name === e.cate)
    if (!legend) {
      console.warn(
        `[buildAllLayers] no legend for cate=${e.cate} in relation=${e.rel.relation_name} (layer_id=${e.rel.layer_id})`,
      )
    }
    const baseId = layerIdOf(e.rel.layer_id, e.z_val, e.cate)
    const type = GEOM_TO_TYPE[e.rel.geometry_type]
    const source = String(e.rel.layer_id)
    const sourceLayer = sourceLayerOf(e.rel.layer_id)
    const filter = [
      'all',
      ['==', ['get', 'Z_VAL'], `${e.z_val}`], // Z_VAL is string in test data
      ['==', ['get', e.rel.catetitle_field], e.cate],
    ]
    const paint = buildPaint(e.rel, legend, e.cate)

    // Emit `copies` layers per entry. k=0 keeps the original id (so multiplier=1
    // is identical to before); k>=1 gets a __dupK suffix. All copies share the
    // same source/source-layer/filter/paint — perf test isolates layer count,
    // not tile traffic. Copies stay adjacent so stacking order is unchanged.
    for (let k = 0; k < copies; k++) {
      layers.push({
        id: k === 0 ? baseId : `${baseId}__dup${k}`,
        type,
        source,
        'source-layer': sourceLayer,
        filter: [...filter],
        layout: { visibility: 'visible' },
        paint: { ...paint },
      } as MapboxGL.AnyLayer)
    }
  }

  return layers
}
