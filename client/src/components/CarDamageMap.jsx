import { Component, Suspense, lazy, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import {
  IconRotate360, IconCrosshair, IconTrash, IconCurrentLocation, IconFocusCentered,
} from '@tabler/icons-react'
import CarDamageDiagram from './CarDamageDiagram'
import { VIEW_PRESETS } from './damage/views'
import { EASE_OUT } from './motion'

// three.js is only downloaded when a damage map is actually on screen.
const DamageScene = lazy(() => import('./damage/DamageScene'))

const LEGACY_VIEWS = new Set(['side', 'top', 'front', 'rear'])
const is3d = (mk) => mk.view === '3d'

const hasWebGL = () => {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

// If WebGL fails mid-session (driver reset, context lost), drop back to the
// flat 4-view diagram instead of leaving a blank panel.
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

const SceneLoading = () => (
  <div className="absolute inset-0 grid place-items-center">
    <div className="flex flex-col items-center gap-3">
      <div className="w-9 h-9 rounded-full border-2 border-signal/20 border-t-signal animate-spin" />
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">Loading 3D model</span>
    </div>
  </div>
)

const PointsChip = ({ count }) => (
  <div
    id="damage-points-readout"
    className={`flex items-center gap-2 h-7 px-3 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] border transition-colors duration-300
      ${count > 0 ? 'text-[#ff8794] border-[#ff3b4e]/30 bg-[#ff3b4e]/10' : 'text-white/45 border-white/10 bg-white/[0.03]'}`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${count > 0 ? 'bg-[#ff3b4e] shadow-[0_0_8px_2px_rgba(255,59,78,0.7)]' : 'bg-white/30'}`} />
    {count} {count === 1 ? 'Point' : 'Points'}
  </div>
)

/**
 * 3D damage map — a rotatable car the advisor clicks to drop numbered damage
 * pins exactly where the damage is. Same contract as the old 4-view diagram:
 * `value` is the marker array, `onChange` receives the next array, and
 * `readOnly` shows saved markers without editing. Markers saved by the old
 * 2D diagram are still shown, on the 2D diagram they were marked on.
 */
export const CarDamageMap = ({ value = [], onChange, readOnly = false }) => {
  const [webgl] = useState(hasWebGL)
  const [touch] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches)
  const legacy = useMemo(() => value.filter((mk) => LEGACY_VIEWS.has(mk.view)), [value])
  const markers = useMemo(() => value.filter(is3d), [value])

  const [hoverZone, setHoverZone] = useState('')
  const [activeIndex, setActiveIndex] = useState(null)
  const [view, setView] = useState('iso')
  const [command, setCommand] = useState(() => ({ ...VIEW_PRESETS[0], dur: 1500, id: 0 }))

  // Latest props for the stable callbacks handed to the (memoised) scene.
  const badgeLayer = useRef(null)
  const latest = useRef({ legacy, markers, onChange })
  useLayoutEffect(() => { latest.current = { legacy, markers, onChange } })

  const commit = useCallback((next3d) => {
    const { legacy: l, onChange: cb } = latest.current
    cb?.([...l, ...next3d])
  }, [])

  const addMarker = useCallback((mk) => {
    const { markers: cur } = latest.current
    if (cur.some((o) => o.x === mk.x && o.y === mk.y && o.z === mk.z)) return
    commit([...cur, mk])
    setActiveIndex(cur.length)
  }, [commit])

  const removeMarker = useCallback((idx) => {
    commit(latest.current.markers.filter((_, i) => i !== idx))
    setActiveIndex(null)
  }, [commit])

  const updateNote = (idx, note) => commit(markers.map((mk, i) => (i === idx ? { ...mk, note } : mk)))

  const goTo = useCallback((preset) => {
    setView(preset.key)
    setCommand({ ...preset, id: Date.now() })
  }, [])

  const focusMarker = useCallback((idx) => {
    const mk = latest.current.markers[idx]
    if (!mk) return
    setActiveIndex(idx)
    setView('')
    setCommand({ dir: [mk.nx, mk.ny + 0.45, mk.nz], dist: 5.4, id: Date.now() })
  }, [])

  // No WebGL at all: keep the job moving on the flat diagram.
  if (!webgl) return <CarDamageDiagram value={value} onChange={onChange} readOnly={readOnly} />

  const legacyPanel = legacy.length > 0 && (
    <CarDamageDiagram value={legacy} onChange={(next) => onChange?.([...next, ...markers])} readOnly={readOnly} />
  )
  if (readOnly && markers.length === 0) return legacyPanel || null

  const fallback2d = <CarDamageDiagram value={value} onChange={onChange} readOnly={readOnly} />

  return (
    <div className="space-y-3">
      {legacyPanel}
      <section
        aria-label="3D vehicle damage map"
        className="relative rounded-2xl overflow-hidden bg-ink text-white ring-1 ring-white/[0.06] shadow-[0_24px_60px_-28px_rgba(5,10,20,0.75)]"
      >
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-white/[0.06] bg-gradient-to-b from-white/[0.035] to-transparent">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid place-items-center w-9 h-9 rounded-xl bg-signal/10 ring-1 ring-signal/25 text-signal flex-shrink-0">
              <IconRotate360 size={18} stroke={1.75} />
            </div>
            <div className="min-w-0">
              <div className="font-display font-semibold uppercase tracking-[0.08em] text-[15px] leading-none">Damage Map</div>
              <div className="text-[11.5px] text-white/50 mt-1 truncate">
                {readOnly ? 'Recorded at intake · drag to inspect' : `Rotate the car and ${touch ? 'tap' : 'click'} exactly where the damage is`}
              </div>
            </div>
          </div>
          <PointsChip count={markers.length} />
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* Viewport */}
          <div
            className="relative h-[340px] sm:h-[420px] select-none"
            style={{ background: 'radial-gradient(120% 90% at 50% 38%, #14284a 0%, #0a1528 45%, #050A14 100%)' }}
          >
            <SceneBoundary fallback={<div className="absolute inset-0 overflow-auto p-3 bg-ink">{fallback2d}</div>}>
              <Suspense fallback={<SceneLoading />}>
                <div className="absolute inset-0">
                  <DamageScene
                    markers={markers}
                    readOnly={readOnly}
                    onAdd={addMarker}
                    onHover={setHoverZone}
                    command={command}
                    badgeLayer={badgeLayer}
                  />
                </div>
                {/* Numbered badges, positioned each frame by the scene. */}
                <div ref={badgeLayer} className="absolute inset-0 overflow-hidden pointer-events-none">
                  {markers.map((mk, i) => (
                    <button
                      key={`${mk.x},${mk.y},${mk.z}`}
                      type="button"
                      id={`damage-marker-3d-${i}`}
                      onClick={() => (readOnly ? focusMarker(i) : removeMarker(i))}
                      title={readOnly ? `${i + 1}. ${mk.zone}${mk.note ? ` — ${mk.note}` : ''}` : `${i + 1}. ${mk.zone} — click to remove`}
                      aria-label={readOnly ? `Show damage point ${i + 1}: ${mk.zone}` : `Remove damage point ${i + 1}: ${mk.zone}`}
                      style={{ opacity: 0 }}
                      className="group absolute left-0 top-0 p-1.5 transition-opacity duration-150 will-change-transform"
                    >
                      <span
                        className={`relative grid place-items-center w-6 h-6 rounded-full text-[11px] font-bold text-white select-none bg-[#ff3b4e]
                          ring-2 shadow-[0_0_0_4px_rgba(255,59,78,0.25),0_6px_16px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:scale-110
                          ${activeIndex === i ? 'ring-signal scale-110' : 'ring-white/90'}`}
                      >
                        <span className={readOnly ? '' : 'group-hover:opacity-0 transition-opacity'}>{i + 1}</span>
                        {!readOnly && (
                          <span aria-hidden="true" className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity text-[15px] leading-none">×</span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </Suspense>
            </SceneBoundary>

            {/* View presets */}
            <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
              <div
                role="group"
                aria-label="Camera view"
                className="pointer-events-auto flex gap-0.5 p-1 rounded-xl bg-ink/70 backdrop-blur-md ring-1 ring-white/10 overflow-x-auto max-w-full"
              >
                {VIEW_PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    id={`damage-view-${p.key}`}
                    onClick={() => goTo(p)}
                    aria-pressed={view === p.key}
                    className={`relative h-8 px-2 sm:px-3 rounded-lg text-[11.5px] font-semibold tracking-wide whitespace-nowrap transition-colors duration-200
                      ${view === p.key ? 'text-white' : 'text-white/55 hover:text-white'}`}
                  >
                    {view === p.key && (
                      <m.span
                        layoutId="damage-view-pill"
                        className="absolute inset-0 rounded-lg bg-signalDeep shadow-[0_4px_14px_-4px_rgba(30,111,191,0.9)]"
                        transition={{ duration: 0.35, ease: EASE_OUT }}
                      />
                    )}
                    <span className="relative">{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Live target readout */}
            <AnimatePresence>
              {hoverZone && !readOnly && (
                <m.div
                  key="target"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 items-center gap-2 h-8 pl-2.5 pr-3.5 rounded-full bg-ink/80 backdrop-blur-md ring-1 ring-signal/30 pointer-events-none"
                >
                  <IconCrosshair size={14} className="text-signal" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Target</span>
                  <span className="text-[12px] font-semibold text-white whitespace-nowrap">{hoverZone}</span>
                </m.div>
              )}
            </AnimatePresence>

            {/* Hint + reset */}
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 pointer-events-none">
              <p className={`text-[11px] text-white/45 leading-snug max-w-[220px] transition-opacity duration-200 ${hoverZone ? 'sm:opacity-0' : ''}`}>
                Drag to rotate · {touch ? 'Pinch' : 'Scroll'} to zoom{readOnly ? '' : ` · ${touch ? 'Tap' : 'Click'} the car to mark damage`}
              </p>
              <button
                type="button"
                id="damage-view-reset"
                onClick={() => goTo(VIEW_PRESETS[0])}
                aria-label="Reset view"
                title="Reset view"
                className="pointer-events-auto grid place-items-center w-9 h-9 rounded-xl bg-ink/70 backdrop-blur-md ring-1 ring-white/10 text-white/70 hover:text-white hover:ring-white/25 transition-colors"
              >
                <IconFocusCentered size={17} />
              </button>
            </div>
          </div>

          {/* Marked points */}
          <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.06] bg-ink2/60 flex flex-col lg:max-h-[420px]">
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Marked points</h3>
              {!readOnly && markers.length > 0 && (
                <button
                  type="button"
                  id="damage-clear-all"
                  onClick={() => commit([])}
                  className="text-[11px] font-semibold text-white/40 hover:text-[#ff8794] transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>

            {markers.length === 0 ? (
              <div className="flex-1 grid place-items-center px-6 py-8 text-center">
                <div>
                  <div className="mx-auto mb-3 grid place-items-center w-11 h-11 rounded-full ring-1 ring-dashed ring-white/15 text-white/35">
                    <IconCrosshair size={20} stroke={1.5} />
                  </div>
                  <p className="text-[13px] font-semibold text-white/80">No damage marked</p>
                  <p className="text-[12px] text-white/45 mt-1 leading-relaxed">Click any panel, light, glass or wheel to drop a numbered marker.</p>
                </div>
              </div>
            ) : (
              <ol className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-1.5">
                <AnimatePresence initial={false}>
                  {markers.map((mk, i) => (
                    <m.li
                      key={`${mk.x},${mk.y},${mk.z}`}
                      layout
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12, transition: { duration: 0.15 } }}
                      transition={{ duration: 0.3, ease: EASE_OUT }}
                      className={`rounded-xl p-2.5 ring-1 transition-colors duration-200
                        ${activeIndex === i ? 'bg-signal/[0.08] ring-signal/35' : 'bg-white/[0.025] ring-white/[0.06] hover:ring-white/12'}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid place-items-center w-6 h-6 rounded-full bg-[#ff3b4e] text-white text-[11px] font-bold flex-shrink-0 shadow-[0_0_10px_rgba(255,59,78,0.45)]">
                          {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => focusMarker(i)}
                          className="flex-1 min-w-0 text-left text-[13px] font-semibold text-white truncate hover:text-signal transition-colors"
                          title="Show on the car"
                        >
                          {mk.zone || 'Damage point'}
                        </button>
                        <button
                          type="button"
                          onClick={() => focusMarker(i)}
                          aria-label={`Show point ${i + 1} on the car`}
                          className="grid place-items-center w-8 h-8 rounded-lg text-white/45 hover:text-signal hover:bg-white/[0.05] transition-colors"
                        >
                          <IconCurrentLocation size={15} />
                        </button>
                        {!readOnly && (
                          <button
                            type="button"
                            id={`damage-remove-3d-${i}`}
                            onClick={() => removeMarker(i)}
                            aria-label={`Remove point ${i + 1}`}
                            className="grid place-items-center w-8 h-8 rounded-lg text-white/45 hover:text-[#ff8794] hover:bg-[#ff3b4e]/10 transition-colors"
                          >
                            <IconTrash size={15} />
                          </button>
                        )}
                      </div>
                      {readOnly ? (
                        <p className={`mt-1.5 pl-[34px] text-[12px] ${mk.note ? 'text-white/70' : 'text-white/35 italic'}`}>{mk.note || 'No note'}</p>
                      ) : (
                        <input
                          id={`damage-note-3d-${i}`}
                          type="text"
                          value={mk.note || ''}
                          onChange={(e) => updateNote(i, e.target.value)}
                          onFocus={() => setActiveIndex(i)}
                          placeholder="Note — e.g. scratch, dent, crack"
                          aria-label={`Note for point ${i + 1}`}
                          className="mt-2 w-full h-9 px-3 rounded-lg bg-ink/70 border border-white/10 text-[12.5px] text-white placeholder-white/30 focus:outline-none focus:border-signal focus:ring-2 focus:ring-signal/25 transition-colors"
                        />
                      )}
                    </m.li>
                  ))}
                </AnimatePresence>
              </ol>
            )}
            <p className="px-4 pb-3.5 pt-1 text-[10.5px] text-white/35">Left and right are as seen from the driver's seat.</p>
          </aside>
        </div>
      </section>
    </div>
  )
}

export default CarDamageMap
