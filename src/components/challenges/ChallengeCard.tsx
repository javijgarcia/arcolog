import Link from 'next/link'
import { Flame, ChevronRight } from 'lucide-react'
import { getCurrentChallenge } from '@/lib/actions/challenges'

function madridToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())
}

export async function ChallengeCard() {
  const c = await getCurrentChallenge()
  if (!c) return null

  const done = c.my_days >= c.goal
  const pct = Math.min(100, Math.round((c.my_days / c.goal) * 100))
  const today = madridToday()
  const daysLeft = Math.max(
    0,
    Math.round((new Date(c.ends_on).getTime() - new Date(today).getTime()) / 86400000)
  )

  return (
    <Link href="/challenges" className="card p-4 block hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center">
            <Flame className="w-4 h-4 text-brand-500" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{c.title}</p>
            <p className="text-xs text-gray-500">
              {done ? '¡Reto completado!' : `Quedan ${daysLeft} días`}
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-400" />
      </div>
      <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
        <div
          className={`h-full rounded-full ${done ? 'bg-green-500' : 'bg-brand-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 mt-1.5">
        {c.my_days} de {c.goal} días entrenados
      </p>
    </Link>
  )
}
