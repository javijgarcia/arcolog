'use client'

import { useEffect, useRef } from 'react'

/** Fecha de hoy (YYYY-MM-DD) según la zona horaria del dispositivo. */
export function localToday(): string {
  return new Date().toLocaleDateString('en-CA')
}

/**
 * Campo de fecha que arranca en "hoy" según el dispositivo del usuario.
 * Se rellena tras montar (no en el servidor) para que no salga la fecha UTC del servidor.
 */
export function TodayDateInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!el.value) el.value = localToday()

    // Si el formulario se reinicia, vuelve a poner hoy
    const form = el.form
    const onReset = () => setTimeout(() => { if (ref.current) ref.current.value = localToday() }, 0)
    form?.addEventListener('reset', onReset)
    return () => form?.removeEventListener('reset', onReset)
  }, [])

  return <input ref={ref} type="date" {...props} />
}
