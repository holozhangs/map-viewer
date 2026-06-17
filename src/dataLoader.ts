import type {
  BackendResponse,
  RasterAssetRelation,
  SortedVectorRelationNode,
  VectorAssetRelation,
} from './types'

const API_BASE = import.meta.env.VITE_API_BASE ?? ''

const ENDPOINT = '/bac/map-studio/studio-demo/studio-demo-access-token/auth-and-gen-temp'

export interface StudioEntryParams {
  studioSid: string
  accessToken: string
}

export function getStudioEntryParams(): StudioEntryParams {
  // if (import.meta.env.DEV) {
  //   return {
  //     studioSid: import.meta.env.VITE_STUDIO_SID,
  //     accessToken: import.meta.env.VITE_STUDIO_ACCESS_TOKEN,
  //   }
  // }
  const q = new URLSearchParams(window.location.search)
  return {
    studioSid: q.get('story_id') ?? '',
    accessToken: q.get('studio_demo_access_token') ?? '',
  }
}

export async function fetchBackendResponse(
  params: StudioEntryParams,
): Promise<BackendResponse> {
  const resp = await fetch(`${API_BASE}${ENDPOINT}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studio_sid: params.studioSid,
      access_token: params.accessToken,
      studio_type: 'story',
    }),
  })
  if (!resp.ok) throw new Error(`auth-and-gen-temp failed: ${resp.status}`)
  return resp.json()
}

function getTileDomain(): string {
  const parts = window.location.hostname.split('.')
  const base = parts.length > 2 ? parts.slice(1).join('.') : window.location.hostname
  return `${base}/studio-alpaca`
}

export function buildTileUrl(rel: VectorAssetRelation, jwtToken: string): string {
  const url = rel.url
    .replace('{domain}', getTileDomain())
    .replace('{resource_id}', rel.resource_id)
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}auth_token=${encodeURIComponent(jwtToken)}`
}

export function buildRasterTileUrl(rel: RasterAssetRelation, jwtToken: string): string {
  let url = rel.url
    .replace('{domain}', getTileDomain())
    .replace('{resource_id}', rel.resource_id)
    .replace('{asset_aid}', rel.asset_aid)
  // 公开 raster(如 google.com)不需要 auth_token,只对带 {domain} 占位符的内部资源附加
  if (rel.url.includes('{domain}')) {
    const sep = url.includes('?') ? '&' : '?'
    url = `${url}${sep}auth_token=${encodeURIComponent(jwtToken)}`
  }
  return url
}

export function orderRasterRelations(
  relations: RasterAssetRelation[],
  sortedIds: number[] | null | undefined,
): RasterAssetRelation[] {
  const visible = relations.filter((r) => r.is_show !== false)
  if (!sortedIds || sortedIds.length === 0) return visible
  const byId = new Map(visible.map((r) => [r.relation_id, r]))
  // sorted_raster_relation_ids 数组中 index 靠前 = 视觉在上 = 后 add。
  // 所以遍历顺序需 reverse,让"先出现"的 raster 排在 addLayer 序列末尾。
  const out: RasterAssetRelation[] = []
  for (const id of [...sortedIds].reverse()) {
    const rel = byId.get(id)
    if (rel) {
      out.push(rel)
      byId.delete(id)
    }
  }
  for (const rel of byId.values()) out.push(rel)
  return out
}

function flattenRelationTree(node: SortedVectorRelationNode | null | undefined): number[] {
  if (!node) return []
  if (node.type === 'mvt' && typeof node.relation_id === 'number') {
    return [node.relation_id]
  }
  const ids: number[] = []
  for (const child of node.children ?? []) ids.push(...flattenRelationTree(child))
  return ids
}

export function orderVectorRelations(
  relations: VectorAssetRelation[],
  sorted: SortedVectorRelationNode | null | undefined,
): VectorAssetRelation[] {
  const visible = relations.filter((r) => r.is_show !== false)
  const orderedIds = flattenRelationTree(sorted)
  if (orderedIds.length === 0) return visible

  const byId = new Map(visible.map((r) => [r.relation_id, r]))
  const out: VectorAssetRelation[] = []
  for (const id of orderedIds) {
    const rel = byId.get(id)
    if (rel) {
      out.push(rel)
      byId.delete(id)
    }
  }
  for (const rel of byId.values()) out.push(rel)
  return out
}
