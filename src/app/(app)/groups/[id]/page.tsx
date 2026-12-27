import { notFound } from 'next/navigation'
import { getGroupDetail, getMemberStats, getGroupActivity } from '@/lib/actions/groups'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { TrendingUp, Target, Trophy, Clock } from 'lucide-react'
import Link from 'next/link'
import type { Metadata } from 'next'
import { CopyButton } from './CopyButton'
import { getScheduledTrainings } from '@/lib/actions/scheduled'
import { ScheduleForm } from './ScheduleForm'
import { MODALITY_LABELS } from '@/types'
import { formatDate } from '@/lib/utils'
import {
  LeaveGroupButton,
  RemoveMemberButton,
  PromoteMemberButton,
  DemoteMemberButton,
  DeleteScheduledButton,
} from './GroupActions'
import { GroupCalendar } from './GroupCalendar'
import { GroupRanking } from './GroupRanking'
import { GroupComparison } from './GroupComparison'
import { ExportButton } from '@/components/ui/ExportButton'

export const metadata: Metadata = { title: 'Grupo' }

const FOCUS_LABELS: Record<string, string> = {
  tecnico: 'Técnico',
  fisico: 'Físico',
  recuperacion: 'Recuperación',
  tirada: 'Tirada',
}

function ScheduledCard({ t, isOwner, groupId }: { t: any; isOwner: boolean; groupId: string }) {
  const completions = t.scheduled_training_completions ?? []
  const completed = completions.filter((c: any) => c.status === 'completado').length
  const pending = completions.filter((c: any) => c.status === 'pendiente').length
  const discarded = completions.filter((c: any) => c.status === 'descartado').length

  const isCompetition = t.event_type === 'competicion'
  const plan: any[] = Array.isArray(t.plan) ? t.plan : []
  const totalArrows = plan.reduce(
    (sum, b) => (b.sets && b.arrows_per_set ? sum + b.sets * b.arrows_per_set : sum),
    0
  )
  const time = t.start_time ? String(t.start_time).slice(0, 5) : null

  return (
    <div className="card p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {isCompetition && <Trophy className="w-4 h-4 text-amber-500" />}
            <p className="font-medium text-slate-900 dark:text-white">
              {isCompetition && t.competition_name ? `${t.competition_name} · ` : ''}
              {formatDate(t.scheduled_date)}
            </p>
            {t.focus && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-medium">
                {FOCUS_LABELS[t.focus] ?? t.focus}
              </span>
            )}
            {t.modality && (
              <span className="badge-blue text-xs">
                {MODALITY_LABELS[t.modality as keyof typeof MODALITY_LABELS]}
              </span>
            )}
          </div>

          {(time || t.duration_min || totalArrows > 0) && (
            <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500 dark:text-slate-400 mb-1">
              {(time || t.duration_min) && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {time}
                  {time && t.duration_min ? ' · ' : ''}
                  {t.duration_min ? `${t.duration_min} min` : ''}
                </span>
              )}
              {totalArrows > 0 && <span>{totalArrows} flechas previstas</span>}
            </p>
          )}

          {t.objective && (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.objective}</p>
          )}
          {t.notes && <p className="text-xs text-slate-400 mt-1">{t.notes}</p>}
        </div>
        {isOwner && <DeleteScheduledButton trainingId={t.id} groupId={groupId} />}
      </div>

      {plan.length > 0 && (
        <details className="rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2">
          <summary className="cursor-pointer text-xs font-medium text-brand-600 dark:text-brand-400 select-none">
            Ver plan ({plan.length} {plan.length === 1 ? 'bloque' : 'bloques'})
          </summary>
          <div className="space-y-2 pt-2">
            {plan.map((b: any, i: number) => (
              <div key={i} className="text-sm">
                <p className="font-medium text-slate-900 dark:text-white">
                  <span className="text-slate-400 mr-2">{i + 1}</span>
                  {b.name}
                </p>
                {(b.sets || b.arrows_per_set || b.distance_meters) && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 ml-5">
                    {b.sets && b.arrows_per_set ? `${b.sets} × ${b.arrows_per_set} flechas` : ''}
                    {b.sets && !b.arrows_per_set ? `${b.sets} series` : ''}
                    {!b.sets && b.arrows_per_set ? `${b.arrows_per_set} flechas` : ''}
                    {b.distance_meters
                      ? `${b.sets || b.arrows_per_set ? ' · ' : ''}${b.distance_meters} m`
                      : ''}
                  </p>
                )}
                {b.notes && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 ml-5 italic">{b.notes}</p>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {completions.length > 0 && (
        <div className="flex gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs text-green-600 dark:text-green-400">✅ {completed} completados</span>
          <span className="text-xs text-amber-600 dark:text-amber-400">⏳ {pending} pendientes</span>
          {discarded > 0 && <span className="text-xs text-slate-400">❌ {discarded} descartados</span>}
        </div>
      )}
    </div>
  )
}

export default async function GroupDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  const group = await getGroupDetail(params.id)
  if (!group) notFound()

  const isOwner = group.owner_id === user.id
  const members = group.group_members ?? []
  const [scheduledTrainings, groupActivity] = await Promise.all([
    getScheduledTrainings(params.id),
    getGroupActivity(params.id),
  ])

  // Obtener stats de cada miembro
  const memberStats = await Promise.all(
    members.map(async (m: any) => ({
      member: m,
      stats: await getMemberStats(m.user_id),
    }))
  )

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
  const upcoming = scheduledTrainings.filter((t: any) => t.scheduled_date >= today)
  const past = scheduledTrainings
    .filter((t: any) => t.scheduled_date < today)
    .reverse()

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">{group.name}</h1>
          {group.description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{group.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          {!isOwner && <LeaveGroupButton groupId={group.id} />}
        </div>
      </div>

      {/* Exportar datos del grupo */}
      {isOwner && (
        <div className="flex justify-end">
          <ExportButton type="group" groupId={group.id} label="Exportar grupo" />
        </div>
      )}

      {/* Código de invitación (solo entrenador) */}
      {isOwner && (
        <div className="card p-5">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Código de invitación</p>
          <div className="flex items-center gap-3">
            <code className="flex-1 text-center text-2xl font-mono font-bold tracking-widest text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/20 rounded-xl py-3">
              {group.invite_code}
            </code>
            <CopyButton code={group.invite_code} />
          </div>
          <p className="text-xs text-slate-400 mt-2">Comparte este código con tus arqueros para que se unan al grupo</p>
        </div>
      )}

      {/* Miembros */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Miembros ({members.length})
        </h2>

        {memberStats.map(({ member, stats }) => (
          <div key={member.id} className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">
                  {member.profiles?.full_name ?? 'Arquero'}
                  {member.user_id === user.id && <span className="text-xs text-slate-400 ml-2">(tú)</span>}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {member.role === 'entrenador' ? '🧑‍🏫 Entrenador' : '🏹 Arquero'}
                  {stats.lastSession && ` · Último entreno: ${new Date(stats.lastSession).toLocaleDateString('es-ES')}`}
                </p>
              </div>
              {member.user_id !== user.id && (
                <div className="flex items-center gap-2">
                  <Link
                    href={`/groups/${params.id}/member/${member.user_id}`}
                    className="btn-secondary text-xs py-1.5"
                  >
                    Ver perfil
                  </Link>
                  {isOwner && (
                    <>
                      {member.role === 'arquero' ? (
                        <PromoteMemberButton
                          groupId={group.id}
                          userId={member.user_id}
                          memberName={member.profiles?.full_name ?? 'este arquero'}
                        />
                      ) : (
                        <DemoteMemberButton
                          groupId={group.id}
                          userId={member.user_id}
                          memberName={member.profiles?.full_name ?? 'este entrenador'}
                        />
                      )}
                      <RemoveMemberButton
                        groupId={group.id}
                        userId={member.user_id}
                        memberName={member.profiles?.full_name ?? 'este arquero'}
                      />
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Stats del miembro */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center mb-1">
                  <Target className="w-3.5 h-3.5 text-brand-500" />
                </div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{stats.totalArrows.toLocaleString('es-ES')}</p>
                <p className="text-xs text-slate-400">Flechas</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center mb-1">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-500" />
                </div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{stats.totalSessions}</p>
                <p className="text-xs text-slate-400">Sesiones</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-center">
                <div className="flex items-center justify-center mb-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">{stats.personalBest ?? '—'}</p>
                <p className="text-xs text-slate-400">Mejor marca</p>
              </div>
            </div>

            {/* Últimas puntuaciones */}
            {stats.recentScores.length > 0 && (
              <div>
                <p className="text-xs text-slate-400 mb-2">Últimas sesiones</p>
                <div className="flex gap-1.5">
                  {stats.recentScores.map((s, i) => (
                    <div key={i} className="flex-1 bg-brand-50 dark:bg-brand-900/20 rounded-lg px-2 py-1.5 text-center">
                      <p className="text-sm font-bold text-brand-700 dark:text-brand-300">{s.score}</p>
                      <p className="text-xs text-slate-400">{new Date(s.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Crear eliminatoria */}
      {isOwner && (
        <div className="flex justify-end">
          <Link
            href={`/eliminations/new?group_id=${group.id}`}
            className="btn-secondary flex items-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            Crear eliminatoria
          </Link>
        </div>
      )}

      {/* Calendario del grupo */}
      <div className="card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Calendario del grupo</h2>
        <GroupCalendar
          scheduled={groupActivity.scheduled}
          activity={groupActivity.activity}
        />
      </div>

      {/* Ranking del grupo */}
      <div className="card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">🏆 Ranking del grupo</h2>
        <GroupRanking groupId={group.id} />
      </div>

      {/* Comparativa entre miembros */}
      <div className="card p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">📊 Comparativa de progreso</h2>
        <GroupComparison groupId={group.id} />
      </div>

      {/* Entrenamientos programados */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Entrenamientos programados
        </h2>

        {isOwner && <ScheduleForm groupId={group.id} />}

        {scheduledTrainings.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
            No hay entrenamientos programados
          </p>
        ) : (
          <>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">
                No hay eventos próximos
              </p>
            ) : (
              <div className="space-y-2">
                {upcoming.map((t: any) => (
                  <ScheduledCard key={t.id} t={t} isOwner={isOwner} groupId={group.id} />
                ))}
              </div>
            )}

            {past.length > 0 && (
              <details className="pt-2">
                <summary className="cursor-pointer text-sm font-medium text-slate-500 dark:text-slate-400 select-none">
                  Anteriores ({past.length})
                </summary>
                <div className="space-y-2 pt-3">
                  {past.map((t: any) => (
                    <ScheduledCard key={t.id} t={t} isOwner={isOwner} groupId={group.id} />
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  )
}
