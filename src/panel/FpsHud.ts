// Always-on FPS HUD for performance testing.
// Counts requestAnimationFrame callbacks per interval and renders the rate to a
// fixed-position badge. Because rAF is throttled when the main thread is busy
// rendering map layers, this reflects real interaction smoothness (pan/zoom),
// not just the display refresh rate.

let mounted = false

export function mountFpsHud(): void {
  if (mounted || typeof document === 'undefined') return
  mounted = true

  const el = document.createElement('div')
  el.id = 'fps-hud'
  el.style.cssText =
    'position:fixed;top:8px;right:8px;z-index:9999;padding:2px 8px;' +
    'font:12px/1.4 monospace;background:rgba(0,0,0,.6);color:#0f0;' +
    'border-radius:4px;pointer-events:none;user-select:none'
  el.textContent = '-- fps'
  document.body.appendChild(el)

  let frames = 0
  let last = performance.now()
  let minFps = Infinity

  const tick = (now: number) => {
    frames++
    const elapsed = now - last
    if (elapsed >= 500) {
      const fps = Math.round((frames * 1000) / elapsed)
      minFps = Math.min(minFps, fps)
      el.textContent = `${fps} fps (min ${minFps})`
      frames = 0
      last = now
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
