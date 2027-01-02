'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateCompletionStatus } from '@/lib/actions/scheduled'
import { MODALITY_LABELS } from '@/types'
import { formatDate } from '@/lib/utils'
import { Calendar, Check, X, Trophy, ChevronDown, Clock } from 'lucide-react'

const FOCUS_LABELS: Record<string, string> = {
  tecnico: 'Técnico',
  fisico: 'Físico',
  recuperacion: 'Recuperación',
  tirada: 'Tirada',
}

type PlanBlock = {
  name: string
  sets: number | null
  arrows_per_set: number | null
  distance_meters: number | null
  notes: string | null
}

export function PendingTrainingCard({ completion, today: todayProp }: { completion: any; today?: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPlan, setShowPlan] = useState(false)
  const training = completion.scheduled_trainings
  const isCompetition = training.event_type === 'competicion'

  // 'today' lo calcula el servidor con la zona horaria del usuario; si no llega, se usa la del dispositivo
  const today = todayProp ?? new Date().toLocaleDateString('en-CA')
  const isPast = training.scheduled_date < today

  const plan: PlanBlock[] = Array.isArray(training.plan) ? training.plan : []
  const totalArrows = plan.reduce(
    (sum, b) => (b.sets && b.arrows_per_set ? sum + b.sets * b.arrows_per_set : sum),
    0
  )
  const hasDetails = plan.length > 0 || !!training.notes
  const time = training.start_time ? String(training.start_time).slice(0, 5) : null

  // Sesiones sin flechas (físico / recuperación): se cierran con un solo toque
  const isNoArrows =
    !isCompetition &&
    (training.focus === 'fisico' || training.focus === 'recuperacion') &&
    totalArrows === 0

  async function handleDone() {
    setLoading(true)
    await updateCompletionStatus(completion.id, 'completado')
    router.refresh()
    setLoading(false)
  }

  async function handleDiscard() {
    if (!confirm('Marcar como no realizado?')) return
    setLoading(true)
    await updateCompletionStatus(completion.id, 'descartado')
    router.refresh()
    setLoading(false)
  }

  return (
    <div className={`card p-4 space-y-3 ${isPast ? 'border-amber-200 dark:border-amber-800' : ''}`}>
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isCompetition ? 'bg-amber-50 dark:bg-amber-900/20' : isPast ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-brand-50 dark:bg-brand-900/20'}`}>
          {isCompetition
            ? <Trophy className="w-5 h-5 text-amber-500" />
            : <Calendar className={`w-5 h-5 ${isPast ? 'text-amber-500' : 'text-brand-500'}`} />
          }
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-900 dark:text-white text-sm">
            {isCompetition ? training.competition_name ?? 'Competición' : formatDate(training.scheduled_date)}
            {isPast && <span className="text-amber-500 text-xs ml-2">Pendiente</span>}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isCompetition ? formatDate(training.scheduled_date) : ''}
            {training.modality ? ` - ${MODALITY_LABELS[training.modality as keyof typeof MODALITY_LABELS]}` : ''}
            {training.distance_meters ? ` - ${training.distance_meters}m` : ''}
            {training.objective && !isCompetition ? ` - ${training.objective}` : ''}
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          {isNoArrows ? (
            <button
              type="button"
              onClick={handleDone}
              disabled={loading}
              className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              {loading ? 'Guardando...' : 'Hecho'}
            </button>
          ) : (
            <a
              href={isCompetition
                ? `/competitions/new?scheduled=${completion.id}&modality=${training.modality ?? ''}&name=${encodeURIComponent(training.competition_name ?? '')}&date=${training.scheduled_date}`
                : `/training/new?scheduled=${completion.id}&modality=${training.modality ?? ''}&distance=${training.distance_meters ?? ''}&objective=${encodeURIComponent(training.objective ?? '')}&arrows=${totalArrows || ''}`
              }
              className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              Registrar
            </a>
          )}
          {isPast && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={loading}
              className="btn-secondary text-xs py-1.5 px-3"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Resumen del plan */}
      {(training.focus || time || training.duration_min || totalArrows > 0) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {training.focus && (
            <span className="px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium">
              {FOCUS_LABELS[training.focus] ?? training.focus}
            </span>
          )}
          {(time || training.duration_min) && (
            <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Clock className="w-3 h-3" />
              {time}
              {time && training.duration_min ? ' · ' : ''}
              {training.duration_min ? `${training.duration_min} min` : ''}
            </span>
          )}
          {totalArrows > 0 && (
            <span className="text-slate-500 dark:text-slate-400">{totalArrows} flechas previstas</span>
          )}
        </div>
      )}

      {/* Detalle del plan */}
      {hasDetails && (
        <div>
          <button
            type="button"
            onClick={() => setShowPlan(!showPlan)}
            className="flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-brand-400"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showPlan ? 'rotate-180' : ''}`} />
            {showPlan ? 'Ocultar plan' : 'Ver plan'}
          </button>

          {showPlan && (
            <div className="mt-2 space-y-2">
              {plan.map((b, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                >
                  <p className="font-medium text-slate-900 dark:text-white">
                    <span className="text-slate-400 mr-2">{i + 1}</span>
                    {b.name}
                  </p>
                  {(b.sets || b.arrows_per_set || b.distance_meters) && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 ml-5">
                      {b.sets && b.arrows_per_set ? `${b.sets} × ${b.arrows_per_set} flechas` : ''}
                      {b.sets && !b.arrows_per_set ? `${b.sets} series` : ''}
                      {!b.sets && b.arrows_per_set ? `${b.arrows_per_set} flechas` : ''}
                      {b.distance_meters ? `${b.sets || b.arrows_per_set ? ' · ' : ''}${b.distance_meters} m` : ''}
                    </p>
                  )}
                  {b.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 ml-5 italic">{b.notes}</p>
                  )}
                </div>
              ))}

              {training.notes && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-amber-50 dark:bg-amber-900/10 rounded-lg px-3 py-2">
                  <span className="font-medium">Indicaciones:</span> {training.notes}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
