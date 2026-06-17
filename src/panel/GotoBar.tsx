import { useEffect, useState } from 'react'
import { Input, message } from 'antd'
import type * as MapboxGL from 'mapbox-gl'

interface Props {
  map: MapboxGL.Map
}

function parseLatLng(value: string): [number, number] | null {
  const m = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/)
  if (!m) return null
  const lat = Number(m[1])
  const lng = Number(m[2])
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return [lng, lat]
}

function formatCenter(map: MapboxGL.Map): string {
  const c = map.getCenter()
  return `${c.lat.toFixed(6)},${c.lng.toFixed(6)}`
}

export function GotoBar({ map }: Props) {
  const [value, setValue] = useState(() => formatCenter(map))

  useEffect(() => {
    const update = () => setValue(formatCenter(map))
    map.on('move', update)
    update()
    return () => {
      map.off('move', update)
    }
  }, [map])

  const handleGo = () => {
    const lngLat = parseLatLng(value)
    if (!lngLat) {
      message.error('Invalid coordinate. Format: lat,lng (e.g. 32.909857,-117.232927)')
      return
    }
    map.easeTo({ center: lngLat, zoom: Math.max(map.getZoom(), 15), duration: 0 })
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10,
        display: 'flex',
        gap: 8,
        background: 'rgba(255,255,255,0.85)',
        padding: 4,
        borderRadius: 6,
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <Input
        placeholder="lat,lng"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onPressEnter={handleGo}
        style={{ width: 280, background: 'transparent' }}
        variant="borderless"
      />
    </div>
  )
}
