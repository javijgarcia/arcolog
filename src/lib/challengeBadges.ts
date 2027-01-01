// Definiciones de las insignias de retos (no es un archivo 'use server')

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

export interface ChallengeBadgeInfo {
  emoji: string
  label: string
  description: string
}

const YEAR_STEPS: Record<number, { emoji: string; label: string }> = {
  3: { emoji: '🥉', label: 'Constancia 3/12' },
  6: { emoji: '🥈', label: 'Constancia 6/12' },
  9: { emoji: '🥇', label: 'Constancia 9/12' },
  10: { emoji: '🏆', label: 'Arquero constante' },
}

/** month_2027_01 -> info mensual; year_2027_10 -> info anual; otro -> null */
export function challengeBadgeInfo(code: string): ChallengeBadgeInfo | null {
  const [kind, year, n] = code.split('_')
  if (kind === 'month') {
    const m = Number(n)
    if (!m || m < 1 || m > 12) return null
    return {
      emoji: '🔥',
      label: `${MONTHS[m - 1][0].toUpperCase()}${MONTHS[m - 1].slice(1)} ${year}`,
      description: `Reto de ${MONTHS[m - 1]} completado`,
    }
  }
  if (kind === 'year') {
    const step = YEAR_STEPS[Number(n)]
    if (!step) return null
    return {
      emoji: step.emoji,
      label: `${step.label} · ${year}`,
      description: `${n} de 12 retos mensuales completados en ${year}`,
    }
  }
  return null
}
