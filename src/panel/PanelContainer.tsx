import { useState } from 'react'
import { Button, Tooltip } from 'antd'
import type * as MapboxGL from 'mapbox-gl'
import type { RasterAssetRelation, VectorAssetRelation } from '../types'
import { LayerPanel } from './LayerPanel'
import { RasterPanel } from './RasterPanel'

type PanelType = 'vector' | 'raster' | null

interface Props {
  map: MapboxGL.Map
  vectorRelations: VectorAssetRelation[]
  rasterRelations: RasterAssetRelation[]
}

export function PanelContainer({ map, vectorRelations, rasterRelations }: Props) {
  const [active, setActive] = useState<PanelType>('vector')

  const toggle = (panel: PanelType) => {
    setActive((prev) => (prev === panel ? null : panel))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <Tooltip title="Vector Layers">
          <Button
            color={active === 'vector' ? 'primary' : 'default'}
            variant={active === 'vector' ? 'filled' : 'outlined'}
            onClick={() => toggle('vector')}
            icon={
              <svg className="svg-icon-style" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12,16L19.36,10.27L21,9L12,2L3,9L4.63,10.27M12,18.54L4.62,12.81L3,14.07L12,21.07L21,14.07L19.37,12.8L12,18.54Z" />
              </svg>
            }
          />
        </Tooltip>
        <Tooltip title="Raster Layers">
          <Button
            color={active === 'raster' ? 'primary' : 'default'}
            variant={active === 'raster' ? 'filled' : 'outlined'}
            onClick={() => toggle('raster')}
            icon={
              <svg className="svg-icon-style" viewBox="0 0 24 24">
                <path d="M0 0h24v24H0V0z" fill="none" />
                <path fill="currentColor" d="M20 4v12H8V4h12m0-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 9.67l1.69 2.26 2.48-3.1L19 15H9zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z" />
              </svg>
            }
          />
        </Tooltip>
      </div>
      <div style={{ display: active === 'vector' ? 'block' : 'none' }}>
        <LayerPanel map={map} relations={vectorRelations} />
      </div>
      <div style={{ display: active === 'raster' ? 'block' : 'none' }}>
        <RasterPanel map={map} relations={rasterRelations} />
      </div>
    </div>
  )
}
