import { cookies } from 'next/headers'

// Zona horaria por defecto si el navegador aún no ha enviado la suya
export const FALLBACK_TZ = 'Europe/Madrid'

/** Zona horaria del usuario (la guarda TimezoneSync en una cookie). Solo para código de servidor. */
export function getTimezone(): string {
  const raw = cookies().get('tz')?.value
  if (!raw) return FALLBACK_TZ
  let tz = raw
  try { tz = decodeURIComponent(raw) } catch {}
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz })
    return tz
  } catch {
    return FALLBACK_TZ
  }
}

/** Fecha de hoy (YYYY-MM-DD) en la zona horaria del usuario. */
export function todayIn(tz: string = getTimezone()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date())
}
