import { getAchievements, checkAndUnlockAchievements } from '@/lib/actions/achievements'
import { getChallengeBadges } from '@/lib/actions/challenges'
import { challengeBadgeInfo } from '@/lib/challengeBadges'
import { AchievementBadge } from '@/components/ui/AchievementBadge'
import { ACHIEVEMENTS } from '@/types'
import { Trophy } from 'lucide-react'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Logros' }

export default async function AchievementsPage() {
  await checkAndUnlockAchievements()
  const [achievements, challengeBadges] = await Promise.all([
    getAchievements(),
    getChallengeBadges(),
  ])

  const retos = challengeBadges
    .map(b => ({ code: b.code, info: challengeBadgeInfo(b.code) }))
    .filter((b): b is { code: string; info: NonNullable<ReturnType<typeof challengeBadgeInfo>> } => b.info !== null)

  const total = Object.keys(ACHIEVEMENTS).length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1>Mis logros</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {achievements.length} de {total} logros desbloqueados
        </p>
      </div>

      {achievements.length === 0 ? (
        <div className="card p-12 text-center">
          <Trophy className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 mb-2">Todavía no has desbloqueado ningún logro.</p>
          <p className="text-sm text-slate-400 dark:text-slate-500">Registra tu primera sesión para empezar.</p>
        </div>
      ) : (
        <div className="card p-6">
          <AchievementBadge achievements={achievements} showAll={true} />
        </div>
      )}

      {/* Insignias de retos */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Insignias de retos</h2>
          <Link href="/challenges" className="text-sm text-brand-600 dark:text-brand-400 hover:underline">
            Ver retos
          </Link>
        </div>
        {retos.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Aún no has completado ningún reto mensual.
            </p>
          </div>
        ) : (
          <div className="card p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {retos.map(({ code, info }) => (
              <div
                key={code}
                className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-900/10 p-3 text-center"
              >
                <div className="text-3xl mb-1">{info.emoji}</div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">{info.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{info.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
