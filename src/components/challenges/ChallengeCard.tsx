import Link from 'next/link'
import { getCurrentChallenge } from '@/lib/actions/challenges'

function madridToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())
}

export async function ChallengeCard() {
  const c = await getCurrentChallenge()
  if (!c) return null

  const done = c.my_days >= c.goal
  const today = madridToday()
  const daysLeft = Math.max(
    0,
    Math.round((new Date(c.ends_on).getTime() - new Date(today).getTime()) / 86400000)
  )

  return (
    <Link
      href="/challenges"
      className="block rounded-[28px] bg-brand-600 dark:bg-slate-900 border border-transparent dark:border-slate-700 p-5 text-white hover:opacity-95 transition-opacity"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-diana-gold">{c.title}</p>
          <p className="mt-2 text-2xl font-bold leading-tight tracking-tight">
            {c.goal} días<br />en la diana
          </p>
          <p className="mt-3 text-[13px] text-slate-300">
            {done ? '¡Reto completado!' : `Llevas ${c.my_days} · quedan ${daysLeft} días`}
          </p>
        </div>
        <svg
          width="104"
          height="104"
          viewBox="0 0 116 116"
          className="shrink-0"
          role="img"
          aria-label="Diana con una flecha clavada en el centro"
        >
          <circle cx="56" cy="60" r="54" fill="#FFFFFF" />
          <circle cx="56" cy="60" r="42" fill="#2E78C7" />
          <circle cx="56" cy="60" r="30" fill="#DE3A2C" />
          <circle cx="56" cy="60" r="18" fill="#F6C32B" />
          <circle cx="56" cy="60" r="3" fill="#16161A" />
          <path d="M58 58L98 16" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M98 16l9-2M98 16l2-9M91 23l9-2M91 23l2-9" stroke="#DE3A2C" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>

      <div
        className="mt-5 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${c.goal}, minmax(0, 1fr))` }}
        role="img"
        aria-label={`${c.my_days} de ${c.goal} días completados`}
      >
        {Array.from({ length: c.goal }).map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full ${i < c.my_days ? 'bg-diana-gold' : 'bg-white/20'}`}
          />
        ))}
      </div>
    </Link>
  )
}
