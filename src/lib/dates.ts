// Aritmética de fechas YYYY-MM-DD que no depende de la zona horaria del servidor.
// Se calcula a mediodía UTC para evitar saltos por horario de verano.

function parse(date: string): Date {
  return new Date(`${date}T12:00:00Z`)
}

function format(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  const d = parse(date)
  d.setUTCDate(d.getUTCDate() + days)
  return format(d)
}

/** Lunes de la semana a la que pertenece la fecha. */
export function mondayOf(date: string): string {
  const d = parse(date)
  const dow = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dow)
  return format(d)
}

export function subMonths(date: string, months: number): string {
  const d = parse(date)
  d.setUTCMonth(d.getUTCMonth() - months)
  return format(d)
}

export function subYears(date: string, years: number): string {
  const d = parse(date)
  d.setUTCFullYear(d.getUTCFullYear() - years)
  return format(d)
}
