'use client'

import { useState, useRef } from 'react'
import type { Modality } from '@/types'
import type { FaceId } from '@/lib/rounds'

interface ImpactPoint {
  x: number
  y: number
  score: string
  arrowNumber: number
  spot: number
}

interface Props {
  modality: Modality
  endNumber: number
  arrowsPerEnd: number
  face?: FaceId
  compound?: boolean
  onEndComplete: (end: {
    end_number: number
    arrows: number
    score: number
    arrow_scores: string[]
    impacts: { x: number; y: number }[]
  }) => void
}

// Ajustes de la lupa
const LUPA_SIZE = 112 // diámetro en píxeles
const LUPA_ZOOM = 3.5 // aumentos
const LUPA_GAP = 36 // separación entre el dedo y la lupa
const LUPA_VIEW = 300 / LUPA_ZOOM // unidades de dibujo visibles en la lupa

type Zone = { score: string; maxR: number; color: string }

const GOLD = '#fde047'
const RED = '#ef4444'
const BLUE = '#3b82f6'
const BLACK = '#1f2937'
const WHITE = '#f3f4f6'

function ringColor(s: number) {
  if (s >= 9) return GOLD
  if (s >= 7) return RED
  if (s >= 5) return BLUE
  if (s >= 3) return BLACK
  return WHITE
}

// Dianas WA: anillos equidistantes. El anillo s termina en (11 - s) / 10 del radio
// de la diana completa, y la X es la mitad del 10.
// Compuesto: solo el 10 interior (X) puntúa 10; la parte exterior del 10 puntúa 9.
function buildStandardZones(minScore: number, compound = false): Zone[] {
  const zones: Zone[] = [{ score: 'X', maxR: 0.05, color: GOLD }]
  for (let s = 10; s >= minScore; s--) {
    const score = compound && s === 10 ? '9' : String(s)
    zones.push({ score, maxR: (11 - s) / 10, color: ringColor(s) })
  }
  return zones
}

const ZONES_CAMPO: Zone[] = [
  { score: '6', maxR: 0.12, color: '#fde047' },
  { score: '5', maxR: 0.25, color: '#fde047' },
  { score: '4', maxR: 0.42, color: '#1f2937' },
  { score: '3', maxR: 0.58, color: '#1f2937' },
  { score: '2', maxR: 0.75, color: '#1f2937' },
  { score: '1', maxR: 0.88, color: '#1f2937' },
  { score: 'M', maxR: 1.0, color: '#f9fafb' },
]

const ZONES_3D: Zone[] = [
  { score: '11', maxR: 0.08, color: '#fde047' },
  { score: '10', maxR: 0.20, color: '#fde047' },
  { score: '8', maxR: 0.45, color: '#f3f4f6' },
  { score: '5', maxR: 0.75, color: '#f3f4f6' },
  { score: '0', maxR: 1.0, color: '#e5e7eb' },
]

interface FaceDef {
  width: number
  height: number
  spots: { cx: number; cy: number }[]
  rf: number // radio (en unidades de dibujo) de la diana completa
  minScore: number
  displayWidth: number // ancho máximo en píxeles
}

const FACES: Record<FaceId, FaceDef> = {
  full10: {
    width: 300, height: 300,
    spots: [{ cx: 150, cy: 150 }],
    rf: 140, minScore: 1, displayWidth: 300,
  },
  reduced5: {
    width: 300, height: 300,
    spots: [{ cx: 150, cy: 150 }],
    rf: 140 / 0.6, minScore: 5, displayWidth: 300,
  },
  reduced6: {
    width: 300, height: 300,
    spots: [{ cx: 150, cy: 150 }],
    rf: 140 / 0.5, minScore: 6, displayWidth: 300,
  },
  triple_vertical: {
    width: 150, height: 404,
    spots: [{ cx: 75, cy: 72 }, { cx: 75, cy: 202 }, { cx: 75, cy: 332 }],
    rf: 124, minScore: 6, displayWidth: 190,
  },
  triple_triangular: {
    width: 300, height: 260,
    spots: [{ cx: 150, cy: 72 }, { cx: 88, cy: 182 }, { cx: 212, cy: 182 }],
    rf: 124, minScore: 6, displayWidth: 300,
  },
}

function getLayout(modality: Modality, face: FaceId, compound: boolean) {
  if (modality === 'campo') return { def: FACES.full10, zones: ZONES_CAMPO }
  if (modality === '3d') return { def: FACES.full10, zones: ZONES_3D }
  const def = FACES[face] ?? FACES.full10
  return { def, zones: buildStandardZones(def.minScore, compound) }
}

function getScoreFromPosition(dx: number, dy: number, zones: Zone[]): string {
  const dist = Math.sqrt(dx * dx + dy * dy)
  for (const zone of zones) {
    if (dist <= zone.maxR) return zone.score
  }
  return 'M'
}

function scoreToNumber(score: string): number {
  if (score === 'X') return 10
  if (score === 'M') return 0
  return parseInt(score) || 0
}

const ARROW_COLORS: Record<string, string> = {
  'X': '#ca8a04', '11': '#ca8a04', '10': '#ca8a04', '9': '#ca8a04',
  '8': '#dc2626', '7': '#dc2626',
  '6': '#2563eb', '5': '#2563eb',
  '4': '#111827', '3': '#111827', '2': '#111827', '1': '#111827',
  'M': '#9ca3af', '0': '#9ca3af',
}

// Dibujo de la diana (se reutiliza en la diana principal y en la lupa)
function TargetDrawing({
  zones,
  def,
  impacts,
  markerR,
  markerFont,
  labelMinWidth,
}: {
  zones: Zone[]
  def: FaceDef
  impacts: ImpactPoint[]
  markerR: number
  markerFont: number
  labelMinWidth: number
}) {
  return (
    <>
      {def.spots.map((spot, k) => (
        <g key={k}>
          {/* Anillos */}
          {[...zones].reverse().map((zone, i) => (
            <circle
              key={i}
              cx={spot.cx}
              cy={spot.cy}
              r={zone.maxR * def.rf}
              fill={zone.color}
              stroke={zone.color === BLACK ? '#374151' : '#d1d5db'}
              strokeWidth={0.5}
            />
          ))}

          {/* Cruz central */}
          <line x1={spot.cx - 6} y1={spot.cy} x2={spot.cx + 6} y2={spot.cy} stroke="#9ca3af" strokeWidth={0.5} />
          <line x1={spot.cx} y1={spot.cy - 6} x2={spot.cx} y2={spot.cy + 6} stroke="#9ca3af" strokeWidth={0.5} />

          {/* Puntuaciones */}
          {zones.map((zone, i) => {
            if (zone.score === 'M') return null
            const prevR = i > 0 ? zones[i - 1].maxR * def.rf : 0
            const r = zone.maxR * def.rf
            const w = r - prevR
            if (w < labelMinWidth) return null
            const lightText = zone.color === BLACK || zone.color === RED || zone.color === BLUE
            return (
              <text
                key={i}
                x={spot.cx + (prevR + r) / 2}
                y={spot.cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.min(12, w * 0.7)}
                fill={lightText ? '#f9fafb' : '#6b7280'}
                style={{ userSelect: 'none', pointerEvents: 'none' }}
              >
                {zone.score}
              </text>
            )
          })}
        </g>
      ))}

      {/* Impactos marcados */}
      {impacts.map((impact, i) => {
        const spot = def.spots[impact.spot] ?? def.spots[0]
        const px = spot.cx + impact.x * def.rf
        const py = spot.cy + impact.y * def.rf
        return (
          <g key={i}>
            <circle
              cx={px}
              cy={py}
              r={markerR}
              fill={ARROW_COLORS[impact.score] ?? '#9ca3af'}
              stroke="white"
              strokeWidth={markerR / 4}
            />
            <text
              x={px}
              y={py}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={markerFont}
              fill="white"
              fontWeight="bold"
              style={{ userSelect: 'none', pointerEvents: 'none' }}
            >
              {i + 1}
            </text>
          </g>
        )
      })}
    </>
  )
}

export function ArcheryTarget({ modality, endNumber, arrowsPerEnd, face = 'full10', compound = false, onEndComplete }: Props) {
  const [impacts, setImpacts] = useState<ImpactPoint[]>([])
  // Punto que se está apuntando mientras el dedo está sobre la diana
  const [pending, setPending] = useState<{
    x: number
    y: number
    spot: number
    fx: number
    fy: number
    width: number
  } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const { def, zones } = getLayout(modality, face, compound)
  const isMulti = def.spots.length > 1

  // Posición del puntero respecto a la diana más cercana (1 = borde de la diana completa)
  function readPointer(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    const sx = (e.clientX - rect.left) * (def.width / rect.width)
    const sy = (e.clientY - rect.top) * (def.height / rect.height)

    let best = 0
    let bestDist = Infinity
    def.spots.forEach((s, i) => {
      const d = Math.hypot(sx - s.cx, sy - s.cy)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    })
    const spot = def.spots[best]

    return {
      x: (sx - spot.cx) / def.rf,
      y: (sy - spot.cy) / def.rf,
      spot: best,
      fx: e.clientX - rect.left,
      fy: e.clientY - rect.top,
      width: rect.width,
    }
  }

  function handlePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (impacts.length >= arrowsPerEnd) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = readPointer(e)
    if (p) setPending(p)
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!pending) return
    const p = readPointer(e)
    if (p) setPending(p)
  }

  function handlePointerUp(e: React.PointerEvent<SVGSVGElement>) {
    if (!pending) return
    const p = readPointer(e)
    setPending(null)
    if (p) placeArrow(p.x, p.y, p.spot)
  }

  function handlePointerCancel() {
    setPending(null)
  }

  function placeArrow(x: number, y: number, spot: number) {
    if (impacts.length >= arrowsPerEnd) return

    const score = getScoreFromPosition(x, y, zones)
    const newImpact: ImpactPoint = { x, y, score, arrowNumber: impacts.length + 1, spot }
    const newImpacts = [...impacts, newImpact]
    setImpacts(newImpacts)

    if (newImpacts.length === arrowsPerEnd) {
      const totalScore = newImpacts.reduce((sum, i) => sum + scoreToNumber(i.score), 0)
      onEndComplete({
        end_number: endNumber,
        arrows: arrowsPerEnd,
        score: totalScore,
        arrow_scores: newImpacts.map(i => i.score),
        impacts: newImpacts.map(i => ({ x: i.x, y: i.y })),
      })
      setImpacts([])
    }
  }

  function handleUndo() {
    setImpacts(prev => prev.slice(0, -1))
  }

  const currentScore = impacts.reduce((sum, i) => sum + scoreToNumber(i.score), 0)
  const remaining = arrowsPerEnd - impacts.length

  // Lupa: posición y contenido
  let lupa: React.ReactNode = null
  let pendingMarker: React.ReactNode = null
  if (pending) {
    const spot = def.spots[pending.spot]
    const pxu = spot.cx + pending.x * def.rf
    const pyu = spot.cy + pending.y * def.rf
    const pendingScore = getScoreFromPosition(pending.x, pending.y, zones)

    const left = Math.min(Math.max(pending.fx - LUPA_SIZE / 2, 0), Math.max(pending.width - LUPA_SIZE, 0))
    const above = pending.fy - LUPA_SIZE - LUPA_GAP
    const top = above >= -LUPA_SIZE / 2 ? above : pending.fy + LUPA_GAP

    pendingMarker = (
      <circle
        cx={pxu}
        cy={pyu}
        r={4}
        fill="none"
        stroke="#ef4444"
        strokeWidth={1.5}
        style={{ pointerEvents: 'none' }}
      />
    )

    lupa = (
      <div
        className="absolute pointer-events-none z-20"
        style={{ left, top, width: LUPA_SIZE, height: LUPA_SIZE }}
      >
        <div className="w-full h-full rounded-full overflow-hidden border-4 border-white bg-white shadow-xl ring-1 ring-slate-300">
          <svg
            width={LUPA_SIZE}
            height={LUPA_SIZE}
            viewBox={`${pxu - LUPA_VIEW / 2} ${pyu - LUPA_VIEW / 2} ${LUPA_VIEW} ${LUPA_VIEW}`}
          >
            <TargetDrawing
              zones={zones}
              def={def}
              impacts={impacts}
              markerR={2.5}
              markerFont={2.5}
              labelMinWidth={4}
            />
            {/* Cruz de puntería */}
            <line x1={pxu - 7} y1={pyu} x2={pxu - 1.5} y2={pyu} stroke="#ef4444" strokeWidth={0.6} />
            <line x1={pxu + 1.5} y1={pyu} x2={pxu + 7} y2={pyu} stroke="#ef4444" strokeWidth={0.6} />
            <line x1={pxu} y1={pyu - 7} x2={pxu} y2={pyu - 1.5} stroke="#ef4444" strokeWidth={0.6} />
            <line x1={pxu} y1={pyu + 1.5} x2={pxu} y2={pyu + 7} stroke="#ef4444" strokeWidth={0.6} />
            <circle cx={pxu} cy={pyu} r={0.5} fill="#ef4444" />
          </svg>
        </div>
        <div
          className="absolute left-1/2 -bottom-3 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-xs font-bold text-white shadow"
          style={{ backgroundColor: ARROW_COLORS[pendingScore] ?? '#9ca3af' }}
        >
          {pendingScore}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Tanda #{endNumber} · {remaining} {remaining === 1 ? 'flecha' : 'flechas'} restantes
        </span>
        <span className="text-lg font-bold text-slate-900 dark:text-white">{currentScore} pts</span>
      </div>

      {/* Flechas marcadas */}
      <div className="flex gap-2 min-h-8">
        {impacts.map((impact, i) => (
          <div
            key={i}
            className="flex-1 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{ backgroundColor: ARROW_COLORS[impact.score] ?? '#9ca3af' }}
          >
            {impact.score}
          </div>
        ))}
        {Array.from({ length: remaining }).map((_, i) => (
          <div key={`empty-${i}`} className="flex-1 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600" />
        ))}
      </div>

      {/* Diana SVG */}
      <div className="flex justify-center">
        <div className="relative" style={{ width: def.displayWidth, maxWidth: '100%' }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${def.width} ${def.height}`}
            className={`block w-full h-auto cursor-crosshair touch-none select-none shadow-md ${
              isMulti ? 'rounded-xl bg-white' : 'rounded-full'
            }`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
          >
            <TargetDrawing
              zones={zones}
              def={def}
              impacts={impacts}
              markerR={6}
              markerFont={7}
              labelMinWidth={9}
            />
            {pendingMarker}
          </svg>
          {lupa}
        </div>
      </div>

      <p className="text-xs text-center text-slate-400">
        Mantén pulsado y desliza para afinar. Suelta para colocar la flecha.
        {isMulti ? ' La flecha cuenta en la diana más cercana.' : ''}
      </p>

      {impacts.length > 0 && (
        <button
          type="button"
          onClick={handleUndo}
          className="btn-secondary w-full justify-center text-sm"
        >
          ← Borrar última flecha
        </button>
      )}
    </div>
  )
}
