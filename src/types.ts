export type GeometryType = 'polygon' | 'linestring' | 'point';

export interface Legend {
  legend_name: string
  color: string
  width: number
  radius: number
  transparency: number
  feature_count: number
}

export interface OverlayLegendItem {
  z_val: number
  legend_names: string[]
}

export interface Envelope {
  north_lat: number
  south_lat: number
  east_lng: number
  west_lng: number
}

export interface Center {
  center_lat: number
  center_lng: number
}

export interface VectorAssetRelation {
  relation_id: number
  relation_name: string
  asset_id: number
  asset_aid: string
  asset_name: string
  asset_type: string
  url: string
  resource_id: string
  layer_id: number
  geometry_type: GeometryType
  catetitle_field: string
  legends: Legend[]
  overlay_legends: OverlayLegendItem[] | null
  envelope: Envelope
  center: Center
  is_show: boolean
  is_public: boolean
  is_shared: boolean
  has_access: boolean
  resource_info?: { mvt?: { zoom_min?: number; zoom_max?: number } }
}

export interface RasterAssetRelation {
  relation_id: number
  relation_name: string
  asset_id: number
  asset_aid: string
  asset_name: string
  asset_type: string
  url: string
  resource_id: string
  layer_id: number
  envelope: Envelope
  center: Center
  is_show: boolean
  style_config: { maxzoom?: number; minzoom?: number; opacity?: number; brightness?: number }
}

export interface SortedVectorRelationNode {
  type: 'group' | 'mvt'
  group_name?: string
  relation_id?: number
  children: SortedVectorRelationNode[] | null
}

export interface StoryDetails {
  story_id: number
  story_sid: string
  story_name: string
  init_zoom: number
  zoom_limit: { max_zoom: number; min_zoom: number }
  envelope: Envelope
  center: Center
  vector_asset_relation: VectorAssetRelation[]
  raster_asset_relation: RasterAssetRelation[]
  sorted_vector_relation_ids: SortedVectorRelationNode
  sorted_raster_relation_ids: number[]
}

export interface BackendResponse {
  jwt_token: string
  temp_token_expire_sec: number
  scene_details: Record<string, unknown>
  story_details: StoryDetails
  asset_details: unknown
}
