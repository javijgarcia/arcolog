'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

const FALLBACK_TZ = 'Europe/Madrid'

/** Guarda la zona horaria del dispositivo en una cookie para que el servidor calcule bien "hoy". */
export function TimezoneSync() {
  const router = useRouter()

  useEffect(() => {
    let tz: string | undefined
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch {}
    if (!tz) return

    const match = document.cookie.match(/(?:^|; )tz=([^;]*)/)
    let saved: string | null = null
    if (match) {
      try { saved = decodeURIComponent(match[1]) } catch { saved = match[1] }
    }
    if (saved === tz) return

    document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`
    // Si no había cookie y el usuario está en la zona por defecto, el servidor ya acertó: no recargamos
    if (!saved && tz === FALLBACK_TZ) return
    router.refresh()
  }, [router])

  return null
}
