'use client'

import { useRef, useState } from 'react'
import { createScheduledTraining } from '@/lib/actions/scheduled'
import { useRouter } from 'next/navigation'
import { MODALITY_LABELS } from '@/types'
import { Calendar, Trophy, Plus, Trash2 } from 'lucide-react'

type Focus = 'tecnico' | 'fisico' | 'recuperacion' | 'tirada'

const FOCUS_OPTIONS: { value: Focus; label: string }[] = [
  { value: 'tecnico', label: 'Técnico' },
  { value: 'fisico', label: 'Físico' },
  { value: 'recuperacion', label: 'Recuperación' },
  { value: 'tirada', label: 'Tirada' },
]

type Block = {
  key: number
  name: string
  sets: string
  arrows: string
  distance: string
  notes: string
}

function todayMadrid() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
}

export function ScheduleForm({ groupId }: { groupId: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [eventType, setEventType] = useState<'entrenamiento' | 'competicion'>('entrenamiento')
  const [focus, setFocus] = useState<Focus | ''>('')
  const [blocks, setBlocks] = useState<Block[]>([])
  const nextKey = useRef(1)

  function addBlock() {
    setBlocks(prev => [
      ...prev,
      { key: nextKey.current++, name: '', sets: '', arrows: '', distance: '', notes: '' },
    ])
  }

  function updateBlock(key: number, field: keyof Block, value: string) {
    setBlocks(prev => prev.map(b => (b.key === key ? { ...b, [field]: value } : b)))
  }

  function removeBlock(key: number) {
    setBlocks(prev => prev.filter(b => b.key !== key))
  }

  const totalArrows = blocks.reduce((sum, b) => {
    const s = parseInt(b.sets, 10)
    const a = parseInt(b.arrows, 10)
    return s > 0 && a > 0 ? sum + s * a : sum
  }, 0)

  function reset() {
    setEventType('entrenamiento')
    setFocus('')
    setBlocks([])
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const formData = new FormData(e.currentTarget)
    formData.set('group_id', groupId)
    formData.set('event_type', eventType)

    if (eventType === 'entrenamiento') {
      formData.set('focus', focus)
      const plan = blocks
        .filter(b => b.name.trim())
        .map(b => ({
          name: b.name.trim(),
          sets: b.sets ? parseInt(b.sets, 10) : null,
          arrows_per_set: b.arrows ? parseInt(b.arrows, 10) : null,
          distance_meters: b.distance ? parseInt(b.distance, 10) : null,
          notes: b.notes.trim() || null,
        }))
      formData.set('plan', plan.length ? JSON.stringify(plan) : '')
    }

    const result = await createScheduledTraining(formData)
    if (result?.error) {
      setError(result.error)
      setLoading(false)
      return
    }
    setOpen(false)
    reset()
    router.refresh()
    setLoading(false)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-primary w-full justify-center"
      >
        <Calendar className="w-4 h-4" />
        Programar evento
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
      <h3 className="font-medium text-slate-900 dark:text-white">Nuevo evento</h3>

      {/* Tipo de evento */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setEventType('entrenamiento')}
          className={`p-3 rounded-xl border-2 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            eventType === 'entrenamiento'
              ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Entrenamiento
        </button>
        <button
          type="button"
          onClick={() => setEventType('competicion')}
          className={`p-3 rounded-xl border-2 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            eventType === 'competicion'
              ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          <Trophy className="w-4 h-4" />
          Competición
        </button>
      </div>

      {/* Fecha y hora */}
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0">
          <label className="label">Fecha *</label>
          <input
            name="scheduled_date"
            type="date"
            required
            defaultValue={todayMadrid()}
            className="input w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
          />
        </div>
        <div className="min-w-0">
          <label className="label">Hora</label>
          <input
            name="start_time"
            type="time"
            className="input w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
          />
        </div>
      </div>

      {eventType === 'competicion' && (
        <>
          <div>
            <label className="label">Nombre de la competición</label>
            <input
              name="competition_name"
              type="text"
              className="input"
              placeholder="Ej: Campeonato Regional de Sala"
            />
          </div>
          <div>
            <label className="label">Modalidad</label>
            <select name="modality" className="input" defaultValue="">
              <option value="">Sin especificar</option>
              {Object.entries(MODALITY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        </>
      )}

      {eventType === 'entrenamiento' && (
        <>
          {/* Enfoque */}
          <div>
            <label className="label">Enfoque</label>
            <div className="flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFocus(focus === opt.value ? '' : opt.value)}
                  className={`px-3 py-1.5 rounded-full border text-sm transition-all ${
                    focus === opt.value
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bloques */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="label !mb-0">Plan de la sesión</label>
              {totalArrows > 0 && (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Total: <span className="font-semibold text-slate-900 dark:text-white">{totalArrows}</span> flechas
                </span>
              )}
            </div>

            {blocks.map((b, i) => (
              <div
                key={b.key}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400 w-4">{i + 1}</span>
                  <input
                    type="text"
                    value={b.name}
                    onChange={e => updateBlock(b.key, 'name', e.target.value)}
                    className="input flex-1 min-w-0"
                    placeholder="Ejercicio (ej: Tiro con goma, Bloque a 18 m)"
                  />
                  <button
                    type="button"
                    onClick={() => removeBlock(b.key)}
                    className="btn-ghost p-2 text-slate-400 hover:text-red-500"
                    aria-label="Quitar bloque"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="min-w-0">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Series</label>
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={b.sets}
                      onChange={e => updateBlock(b.key, 'sets', e.target.value)}
                      className="input w-full min-w-0"
                      placeholder="6"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Flechas/serie</label>
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={b.arrows}
                      onChange={e => updateBlock(b.key, 'arrows', e.target.value)}
                      className="input w-full min-w-0"
                      placeholder="6"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Dist. (m)</label>
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={b.distance}
                      onChange={e => updateBlock(b.key, 'distance', e.target.value)}
                      className="input w-full min-w-0"
                      placeholder="18"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={b.notes}
                  onChange={e => updateBlock(b.key, 'notes', e.target.value)}
                  className="input w-full"
                  placeholder="Nota del bloque (opcional)"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={addBlock}
              className="btn-secondary w-full justify-center"
            >
              <Plus className="w-4 h-4" />
              Añadir bloque
            </button>
          </div>

          <div>
            <label className="label">Objetivo</label>
            <input
              name="objective"
              type="text"
              className="input"
              placeholder="Trabajar postura, fuerza..."
            />
          </div>

          {/* Más detalles */}
          <details className="group rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium text-slate-600 dark:text-slate-300 select-none">
              Más detalles
            </summary>
            <div className="space-y-3 pt-3">
              <div>
                <label className="label">Duración estimada (min)</label>
                <input
                  name="duration_min"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  className="input"
                  placeholder="90"
                />
              </div>
              <div>
                <label className="label">Modalidad</label>
                <select name="modality" className="input" defaultValue="">
                  <option value="">Sin especificar</option>
                  {Object.entries(MODALITY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Distancia general (m)</label>
                <input
                  name="distance_meters"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  className="input"
                  placeholder="18"
                />
              </div>
            </div>
          </details>
        </>
      )}

      <div>
        <label className="label">Notas</label>
        <textarea
          name="notes"
          rows={2}
          className="input resize-none"
          placeholder="Indicaciones para los arqueros..."
        />
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            reset()
          }}
          className="btn-secondary flex-1 justify-center"
        >
          Cancelar
        </button>
        <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
          {loading ? 'Guardando...' : 'Programar'}
        </button>
      </div>
    </form>
  )
}
