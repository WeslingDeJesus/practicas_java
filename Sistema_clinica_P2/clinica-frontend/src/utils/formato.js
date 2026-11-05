const LOCALE = 'es-DO'

/** "2026-10-29" -> "29 oct 2026" */
export const formatoFecha = (iso) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'

/** "2026-10-29" -> "jueves, 29 de octubre de 2026" */
export const formatoFechaLarga = (iso) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** "2026-10-29T17:10:28" -> "29 oct 2026, 5:10 p. m." */
export const formatoFechaHora = (iso) =>
  new Date(iso).toLocaleString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

/** "2026-10-29T17:10:28" -> "5:10 p. m." */
export const formatoHora = (iso) =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })

/** "2026-05" -> "may" */
export const nombreMes = (yyyyMm, largo = false) =>
  new Date(`${yyyyMm}-01T00:00:00`).toLocaleDateString(LOCALE, largo ? { month: 'long', year: 'numeric' } : { month: 'short' })

/** Fecha local en formato ISO "2026-11-05" (sin el desfase de toISOString). */
export const fechaISO = (fecha = new Date()) => {
  const f = new Date(fecha)
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`
}

export const sumarDias = (iso, dias) => {
  const f = new Date(`${iso}T00:00:00`)
  f.setDate(f.getDate() + dias)
  return fechaISO(f)
}

const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const UNIDADES = [
  ['year', 31536000], ['month', 2592000], ['week', 604800],
  ['day', 86400], ['hour', 3600], ['minute', 60],
]

/** "hace 5 minutos", "ayer", "hace 3 meses" */
export function haceCuanto(iso) {
  const segundos = (new Date(iso).getTime() - Date.now()) / 1000
  for (const [unidad, s] of UNIDADES) {
    if (Math.abs(segundos) >= s) return relativo.format(Math.round(segundos / s), unidad)
  }
  return 'justo ahora'
}

export const nombreCompleto = (p) => (p ? `${p.nombre} ${p.apellido}` : '')
export const nombreMedico = (m) => (m ? `Dr(a). ${m.nombre} ${m.apellido}` : '')
export const iniciales = (p) => `${p?.nombre?.[0] ?? ''}${p?.apellido?.[0] ?? ''}`.toUpperCase()
export const edadTexto = (edad) => (edad == null ? '—' : `${edad} ${edad === 1 ? 'año' : 'años'}`)
export const sexoTexto = (sexo) => ({ MASCULINO: 'Masculino', FEMENINO: 'Femenino' })[sexo] ?? '—'

/** Índice de masa corporal con un decimal, o null si faltan datos. */
export const imc = (pesoKg, alturaCm) =>
  pesoKg && alturaCm ? Math.round((pesoKg / (alturaCm / 100) ** 2) * 10) / 10 : null

export const ESTADOS_CITA = {
  PROGRAMADA: { etiqueta: 'Programada', clase: 'programada' },
  CONFIRMADA: { etiqueta: 'Confirmada', clase: 'confirmada' },
  COMPLETADA: { etiqueta: 'Atendida', clase: 'completada' },
  CANCELADA: { etiqueta: 'Cancelada', clase: 'cancelada' },
  NO_ASISTIO: { etiqueta: 'No asistió', clase: 'no-asistio' },
}

/** Número de receta con ceros a la izquierda: 42 -> "000042" */
export const folio = (id) => String(id).padStart(6, '0')
