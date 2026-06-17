import { useEffect, useMemo, useState } from 'react'
import { Card, Checkbox, Slider, Table } from 'antd'
import type { TableColumnsType } from 'antd'
import type * as MapboxGL from 'mapbox-gl'
import type { GeometryType, Legend, VectorAssetRelation } from '../types'
import {
  initVisibilityFromRelations,
  setCategoryVisibility,
  setRelationVisibility,
  setVectorRelationsOpacity,
  type VisibilityMap,
} from './visibility'

interface Props {
  map: MapboxGL.Map
  relations: VectorAssetRelation[]
}

interface RelationRow {
  key: string
  layerId: string
  rel: VectorAssetRelation
}

interface LegendRow {
  key: string
  layerId: string
  legend: Legend
}

function humanize(name: string): string {
  return name
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

function LegendIcon({ legend, geometryType }: { legend: Legend; geometryType: GeometryType }) {
  const color = legend.color
  const opacity = legend.transparency ?? 1

  if (geometryType.indexOf('line') !== -1) {
    return (
      <div
        style={{
          flex: 'none',
          width: 20,
          height: 4,
          backgroundColor: color,
          marginRight: 12,
          border: '1px solid #d9d9d9',
          borderRadius: 2,
          opacity,
        }}
      />
    )
  }

  if (geometryType === 'point') {
    return (
      <div
        style={{
          flex: 'none',
          width: 10,
          height: 10,
          backgroundColor: color,
          marginLeft: 5,
          marginRight: 12,
          border: '1px solid #d9d9d9',
          borderRadius: '50%',
          opacity,
        }}
      />
    )
  }

  // polygon → 矩形
  return (
    <div
      style={{
        flex: 'none',
        width: 20,
        height: 10,
        backgroundColor: color,
        marginRight: 12,
        border: '1px solid #d9d9d9',
        borderRadius: 2,
        opacity,
      }}
    />
  )
}

export function LayerPanel({ map, relations }: Props) {
  const [vis, setVis] = useState<VisibilityMap>(() =>
    initVisibilityFromRelations(relations),
  )
  const [opacity, setOpacity] = useState(100)

  useEffect(() => {
    setVectorRelationsOpacity(map, relations, opacity / 100)
  }, [map, relations, opacity])

  const rows = useMemo<RelationRow[]>(
    () =>
      relations.map((rel) => ({
        key: String(rel.layer_id),
        layerId: String(rel.layer_id),
        rel,
      })),
    [relations],
  )

  const defaultExpandedRowKeys = useMemo(
    () =>
      rows
        .filter((r) => r.rel.relation_name === 'land' || r.rel.relation_name === 'land_base')
        .map((r) => r.key),
    [rows],
  )

  const toggleCate = (rel: VectorAssetRelation, cate: string, visible: boolean) => {
    const layerId = String(rel.layer_id)
    setVis((prev) => ({
      ...prev,
      [layerId]: { ...prev[layerId], [cate]: visible },
    }))
    setCategoryVisibility(map, rel, cate, visible)
  }

  const toggleRelation = (rel: VectorAssetRelation, visible: boolean) => {
    const layerId = String(rel.layer_id)
    setVis((prev) => {
      const next = { ...prev[layerId] }
      for (const cate of Object.keys(next)) next[cate] = visible
      return { ...prev, [layerId]: next }
    })
    setRelationVisibility(map, rel, visible)
  }

  const columns: TableColumnsType<RelationRow> = [
    {
      title: '',
      dataIndex: 'check',
      width: 40,
      render: (_, { rel, layerId }) => {
        const cateMap = vis[layerId] ?? {}
        const values = Object.values(cateMap)
        const total = values.length
        const on = values.filter(Boolean).length
        const allOn = total > 0 && on === total
        const noneOn = on === 0
        return (
          <Checkbox
            checked={allOn}
            indeterminate={!allOn && !noneOn}
            onChange={(e) => toggleRelation(rel, e.target.checked)}
          />
        )
      },
    },
    { title: 'Layer', render: (_, { rel }) => humanize(rel.relation_name) },
  ]

  const renderLegends = (row: RelationRow) => {
    const legendRows: LegendRow[] = row.rel.legends.map((legend) => ({
      key: `${row.layerId}__${legend.legend_name}`,
      layerId: row.layerId,
      legend,
    }))

    const inner: TableColumnsType<LegendRow> = [
      {
        title: '',
        width: 40,
        render: (_, { legend }) => (
          <Checkbox
            checked={vis[row.layerId]?.[legend.legend_name] ?? false}
            onChange={(e) => toggleCate(row.rel, legend.legend_name, e.target.checked)}
          />
        ),
      },
      {
        title: 'Category',
        render: (_, { legend }) => (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <LegendIcon legend={legend} geometryType={row.rel.geometry_type} />
            <span>{humanize(legend.legend_name)}</span>
          </span>
        ),
      },
    ]

    return (
      <Table
        size="small"
        columns={inner}
        dataSource={legendRows}
        pagination={false}
        showHeader={false}
        rowKey="key"
      />
    )
  }

  return (
    <Card
      size="small"
      title="Layers"
      extra={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 200 }}>
          <span style={{ fontSize: 12, color: '#333' }}>Opacity</span>
          <Slider
            min={0}
            max={100}
            value={opacity}
            onChange={setOpacity}
            style={{ flex: 1 }}
            tooltip={{ formatter: (v) => `${v}%` }}
          />
        </div>
      }
      className="layer-panel-container"
    >
      <Table
        size="small"
        columns={columns}
        dataSource={rows}
        pagination={false}
        showHeader={false}
        rowKey="key"
        scroll={{ y: 'calc(100vh - 139px)' }}
        expandable={{ expandedRowRender: renderLegends, defaultExpandedRowKeys }}
      />
    </Card>
  )
}
