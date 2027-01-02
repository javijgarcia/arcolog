import { getDashboardStats, getProfile } from '@/lib/actions/profile'
import { getTrainingSessions } from '@/lib/actions/training'
import { Target, Plus } from 'lucide-react'
import { formatDate, feelingEmoji } from '@/lib/utils'
import Link from 'next/link'
import type { Metadata } from 'next'
import { TrainingHeatmap } from '@/components/progress/TrainingHeatmap'
import { getMyPendingTrainings, getMyUpcomingTrainings } from '@/lib/actions/scheduled'
import { PendingTrainingCard } from '@/components/training/PendingTrainingCard'
import { getInactiveMembers } from '@/lib/actions/groups'
import { WeekStrip } from '@/components/training/WeekStrip'
import { ChallengeCard } from '@/components/challenges/ChallengeCard'
import { getTimezone, todayIn } from '@/lib/tz'

export const metadata: Metadata = { title: 'Inicio' }

export default async function DashboardPage() {
  const [stats, profile, allSessions, pendingTrainings, upcomingTrainings, inactiveMembers] = await Promise.all([
    getDashboardStats(),
    getProfile(),
    getTrainingSessions(),
    getMyPendingTrainings(),
    getMyUpcomingTrainings(),
    getInactiveMembers(),
  ])
  const firstName = profile?.full_name?.split(' ')[0] ?? 'Arquero'
  const tz = getTimezone()
  const today = todayIn(tz)

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-7">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
            {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz })}
          </p>
          <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Hola, {firstName}
          </h1>
        </div>
        {(stats?.streak ?? 0) > 0 && (
          <div className="rounded-2xl bg-brand-600 dark:bg-slate-900 border border-transparent dark:border-slate-700 px-4 py-2.5 text-center shrink-0">
            <p className="text-2xl font-extrabold leading-none text-diana-gold">{stats?.streak}</p>
            <p className="mt-1 text-[11px] text-white">días seguidos</p>
          </div>
        )}
      </div>

      {/* Reto del mes */}
      <ChallengeCard />

      {/* Semana */}
      <WeekStrip sessions={allSessions} pending={pendingTrainings} upcoming={upcomingTrainings} />

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard dot="bg-diana-gold" label="Sesiones" value={stats?.totalSessions ?? 0} />
        <StatCard dot="bg-diana-red" label="Flechas tiradas" value={(stats?.totalArrows ?? 0).toLocaleString('es-ES')} />
        <StatCard dot="bg-diana-blue" label="Competiciones" value={stats?.totalCompetitions ?? 0} />
        <StatCard dot="bg-brand-600 dark:bg-white" label="Mejor marca" value={stats?.personalBest ?? '—'} />
      </div>

      {/* Esta semana vs semana anterior */}
      {stats && (stats.thisWeek.sessions > 0 || stats.lastWeek.sessions > 0) && (
        <div className="card p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Esta semana vs semana anterior
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <WeekCompare
              label="Sesiones"
              current={stats.thisWeek.sessions}
              previous={stats.lastWeek.sessions}
            />
            <WeekCompare
              label="Flechas"
              current={stats.thisWeek.arrows}
              previous={stats.lastWeek.arrows}
            />
            <WeekCompare
              label="Puntuación"
              current={stats.thisWeek.score}
              previous={stats.lastWeek.score}
            />
          </div>
          {stats.bestWeekArrows > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 text-right">
              Mejor semana histórica: <strong className="text-slate-800 dark:text-slate-200">{stats.bestWeekArrows} flechas</strong>
            </p>
          )}
        </div>
      )}

      {/* Entrenamientos pendientes */}
      {pendingTrainings.length > 0 && (
        <section>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Entrenamientos pendientes
          </h2>
          <div className="space-y-2">
            {pendingTrainings.map((c: any) => (
              <PendingTrainingCard key={c.id} completion={c} today={today} />
            ))}
          </div>
        </section>
      )}

      {/* Próximos entrenamientos */}
      {upcomingTrainings.length > 0 && (
        <section>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
            Próximos entrenamientos
          </h2>
          <div className="space-y-2">
            {upcomingTrainings.map((c: any) => (
              <PendingTrainingCard key={c.id} completion={c} today={today} />
            ))}
          </div>
        </section>
      )}

      {/* Arqueros inactivos esta semana */}
      {inactiveMembers.length > 0 && (
        <section>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Sin entrenar esta semana
          </h2>
          <div className="card divide-y divide-slate-100 dark:divide-slate-800">
            {inactiveMembers.map((m: any) => (
              <Link
                key={`${m.group_id}-${m.user_id}`}
                href={`/groups/${m.group_id}/member/${m.user_id}`}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                    {(m.full_name ?? '?').trim().charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{m.full_name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{m.group_name}</p>
                </div>
                <span className="text-xs text-amber-700 dark:text-amber-400">Sin entreno</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Quick actions */}
      <div className="flex flex-col gap-3">
        <Link href="/training/new" className="btn-accent">
          <Plus className="w-5 h-5" />
          Registrar entreno
        </Link>
        <Link href="/competitions/new" className="btn-secondary !rounded-2xl !py-3.5 text-base">
          Registrar competición
        </Link>
      </div>

      {/* Actividad y últimas sesiones */}
      {stats && stats.totalSessions > 0 && (
        <section>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">Actividad del año</h2>
          <div className="card p-5">
            <TrainingHeatmap sessions={allSessions} />
          </div>
        </section>
      )}
      {stats && stats.recentSessions.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Últimas sesiones</h2>
            <Link href="/training/history" className="text-sm font-medium text-brand-600 dark:text-diana-gold hover:underline">
              Ver todo
            </Link>
          </div>
          <div className="card divide-y divide-slate-100 dark:divide-slate-800">
            {stats.recentSessions.map((s: any) => (
              <Link key={s.id} href={`/training/${s.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <div className="text-xl">{feelingEmoji(s.feeling_score)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{formatDate(s.session_date)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{s.total_arrows} flechas · {s.distance_meters > 0 ? `${s.distance_meters}m` : 'recorrido'}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {stats && stats.totalSessions === 0 && (
        <div className="card p-10 text-center">
          <div className="w-16 h-16 rounded-full ring-target mx-auto mb-4" aria-hidden="true" />
          <h3 className="font-bold text-slate-900 dark:text-white mb-2">Tu diario empieza aquí</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-xs mx-auto">
            Registra tu primera sesión y empieza a llenar la diana.
          </p>
          <Link href="/training/new" className="btn-primary">
            Registrar primer entreno
          </Link>
        </div>
      )}
    </div>
  )
}

function StatCard({ dot, label, value }: {
  dot: string
  label: string
  value: string | number
}) {
  return (
    <div className="stat-card">
      <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />
      <p className="mt-3 text-3xl font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}

function WeekCompare({ label, current, previous }: {
  label: string
  current: number
  previous: number
}) {
  const diff = current - previous
  const pct = previous > 0 ? Math.round((diff / previous) * 100) : null

  return (
    <div className="text-center">
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      <p className="text-xl font-extrabold text-slate-900 dark:text-white">{current}</p>
      <p className="text-xs mt-0.5">
        {diff === 0 ? (
          <span className="text-slate-500 dark:text-slate-400">igual</span>
        ) : diff > 0 ? (
          <span className="text-green-700 dark:text-green-400">↑ +{diff}{pct !== null ? ` (${pct}%)` : ''}</span>
        ) : (
          <span className="text-red-600 dark:text-red-400">↓ {diff}{pct !== null ? ` (${pct}%)` : ''}</span>
        )}
      </p>
    </div>
  )
}
