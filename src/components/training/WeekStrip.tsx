import { Check } from 'lucide-react'

const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export function WeekStrip({
  sessions,
  pending,
  upcoming,
}: {
  sessions: any[]
  pending: any[]
  upcoming: any[]
}) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
  const base = new Date(`${today}T12:00:00Z`)
  const offset = (base.getUTCDay() + 6) % 7

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base)
    d.setUTCDate(base.getUTCDate() - offset + i)
    return d.toISOString().slice(0, 10)
  })

  const trained = new Set(sessions.map(s => s.session_date))
  const scheduled = new Set(
    [...pending, ...upcoming]
      .map(c => c.scheduled_trainings?.scheduled_date)
      .filter(Boolean)
  )

  const weekCount = days.filter(d => trained.has(d)).length

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Esta semana</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          <span className="font-bold text-slate-900 dark:text-white">{weekCount}</span>{' '}
          {weekCount === 1 ? 'entreno' : 'entrenos'}
        </p>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((date, i) => {
          const isToday = date === today
          const isTrained = trained.has(date)
          const isScheduled = scheduled.has(date)
          const isOverdue = isScheduled && !isTrained && date < today

          let circle = 'bg-slate-100 dark:bg-slate-800 text-slate-400'
          if (isTrained) {
            circle = 'bg-brand-500 text-white'
          } else if (isOverdue) {
            circle = 'border-2 border-amber-400 text-amber-600 dark:text-amber-400'
          } else if (isScheduled) {
            circle = 'border-2 border-brand-500 text-brand-600 dark:text-brand-400'
          }

          return (
            <div key={date} className="flex flex-col items-center gap-1.5">
              <span
                className={`text-xs ${
                  isToday
                    ? 'font-bold text-slate-900 dark:text-white'
                    : 'text-slate-400'
                }`}
              >
                {DAY_LABELS[i]}
              </span>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-medium ${circle}`}
              >
                {isTrained ? <Check className="w-4 h-4" /> : parseInt(date.slice(8), 10)}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-500" /> Entrenado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-brand-500" /> Programado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-400" /> Pendiente
        </span>
      </div>
    </div>
  )
}