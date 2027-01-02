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
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Esta semana</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          <span className="font-extrabold text-slate-900 dark:text-white">{weekCount}</span>{' '}
          {weekCount === 1 ? 'día entrenado' : 'días entrenados'}
        </p>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((date, i) => {
          const isToday = date === today
          const isTrained = trained.has(date)
          const isScheduled = scheduled.has(date)
          const isOverdue = isScheduled && !isTrained && date < today
          const dayNumber = parseInt(date.slice(8), 10)

          let circle = 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          let status = 'sin actividad'
          if (isTrained) {
            circle = 'ring-target'
            if (isToday) {
              circle += ' ring-2 ring-offset-2 ring-brand-600 dark:ring-white ring-offset-white dark:ring-offset-slate-900'
            }
            status = 'entrenado'
          } else if (isToday) {
            circle =
              'bg-white dark:bg-slate-900 border-[3px] border-brand-600 dark:border-white text-slate-900 dark:text-white font-bold'
            status = isScheduled ? 'hoy, con entreno programado' : 'hoy'
          } else if (isOverdue) {
            circle =
              'border-2 border-dashed border-amber-500 text-amber-700 dark:text-amber-400'
            status = 'pendiente'
          } else if (isScheduled) {
            circle =
              'border-2 border-dashed border-slate-400 dark:border-slate-500 text-slate-600 dark:text-slate-300'
            status = 'programado'
          }

          return (
            <div key={date} className="flex flex-col items-center gap-1.5">
              <span
                className={`text-xs ${
                  isToday
                    ? 'font-extrabold text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {DAY_LABELS[i]}
              </span>
              <div
                role="img"
                aria-label={`Día ${dayNumber}: ${status}`}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-medium box-border ${circle}`}
              >
                {isTrained ? null : dayNumber}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="ring-target w-3 h-3" /> Entrenado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border-2 border-dashed border-slate-400 dark:border-slate-500" /> Programado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full border-2 border-dashed border-amber-500" /> Pendiente
        </span>
      </div>
    </div>
  )
}
