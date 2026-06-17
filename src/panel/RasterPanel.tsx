import { useState } from 'react'
import { Card, Checkbox, Table } from 'antd'
import type { TableColumnsType } from 'antd'
import type * as MapboxGL from 'mapbox-gl'
import type { RasterAssetRelation } from '../types'

interface Props {
  map: MapboxGL.Map
  relations: RasterAssetRelation[]
}

interface RasterRow {
  key: string
  rel: RasterAssetRelation
}

function humanize(name: string): string {
  return name
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

export function RasterPanel({ map, relations }: Props) {
  const [vis, setVis] = useState<Record<number, boolean>>(() => {
    const out: Record<number, boolean> = {}
    for (const rel of relations) out[rel.relation_id] = rel.is_show !== false
    return out
  })

  const rows: RasterRow[] = relations.map((rel) => ({
    key: String(rel.relation_id),
    rel,
  }))

  const toggle = (rel: RasterAssetRelation, visible: boolean) => {
    setVis((prev) => ({ ...prev, [rel.relation_id]: visible }))
    const srcId = `raster_${rel.relation_id}`
    if (map.getLayer(srcId)) {
      map.setLayoutProperty(srcId, 'visibility', visible ? 'visible' : 'none')
    }
  }

  const columns: TableColumnsType<RasterRow> = [
    {
      title: '',
      width: 40,
      render: (_, { rel }) => (
        <Checkbox
          checked={vis[rel.relation_id] ?? true}
          onChange={(e) => toggle(rel, e.target.checked)}
        />
      ),
    },
    { title: 'Layer', render: (_, { rel }) => humanize(rel.relation_name) },
  ]

  return (
    <Card size="small" title="Raster Layers" className="layer-panel-container">
      <Table
        size="small"
        columns={columns}
        dataSource={rows}
        pagination={false}
        showHeader={false}
        rowKey="key"
      />
    </Card>
  )
}
