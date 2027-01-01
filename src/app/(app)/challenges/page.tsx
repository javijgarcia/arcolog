import { getChallengesData } from '@/lib/actions/challenges'
import { Flame, Trophy, Medal, Check, Users } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Retos' }

const YEAR_STEPS = [3, 6, 9, 10]

function madridToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())
}

export default async function ChallengesPage() {
  const { challenges, badges, year } = await getChallengesData()
  const today = madridToday()
  const monthsDone = badges.filter(b => b.startsWith(`month_${year}_`)).length
  const current = challenges.find(c => c.starts_on <= today && today <= c.ends_on)

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Retos {year}</h1>
        <p className="text-sm text-gray-500">
          Un reto al mes. Cuenta cada día que entrenas o compites, da igual cuántas sesiones hagas.
        </p>
      </div>

      {current && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Flame className="w-5 h-5 text-brand-500" />
            <h2 className="font-semibold text-gray-900 dark:text-white">{current.title}</h2>
          </div>
          <p className="text-sm text-gray-500 mb-3">{current.description}</p>
          <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div
              className={`h-full rounded-full ${current.my_days >= current.goal ? 'bg-green-500' : 'bg-brand-500'}`}
              style={{ width: `${Math.min(100, (current.my_days / current.goal) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1.5">
            <span>{current.my_days} de {current.goal} días</span>
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {current.completers} {current.completers === 1 ? 'arquero lo ha completado' : 'arqueros lo han completado'}
            </span>
          </div>
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center gap-2 mb-1">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h2 className="font-semibold text-gray-900 dark:text-white">Insignia del año {year}</h2>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Completa 10 de los 12 retos para conseguir la insignia anual. Llevas {monthsDone}.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {YEAR_STEPS.map(step => {
            const earned = badges.includes(`year_${year}_${step}`)
            return (
              <div
                key={step}
                className={`rounded-xl p-3 text-center border ${
                  earned
                    ? 'border-amber-300 bg-amber-50 dark:bg-amber-900/20'
                    : 'border-gray-200 dark:border-gray-800 opacity-60'
                }`}
              >
                <Medal className={`w-6 h-6 mx-auto mb-1 ${earned ? 'text-amber-500' : 'text-gray-400'}`} />
                <p className="text-sm font-bold text-gray-900 dark:text-white">{step}/12</p>
                <p className="text-[10px] text-gray-500">{step === 10 ? 'Anual' : 'Parcial'}</p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Mes a mes</h2>
        <div className="space-y-2">
          {challenges.map(c => {
            const done = badges.includes(c.code)
            const future = c.starts_on > today
            const past = c.ends_on < today
            return (
              <div
                key={c.code}
                className={`flex items-center gap-3 rounded-xl p-2.5 ${future ? 'opacity-50' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    done
                      ? 'bg-green-100 text-green-600 dark:bg-green-900/30'
                      : 'bg-gray-100 text-gray-400 dark:bg-gray-800'
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : <Flame className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                    {c.title.replace('Reto de ', '')}
                  </p>
                  <p className="text-xs text-gray-500">
                    {future ? 'Próximamente' : `${c.my_days} de ${c.goal} días`}
                    {past && !done ? ' · no completado' : ''}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
