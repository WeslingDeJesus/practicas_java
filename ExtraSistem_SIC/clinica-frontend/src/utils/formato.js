const LOCALE = 'es-DO'

/** "2026-10-29" -> "29 oct 2026" */
export const formatoFecha = (iso) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'

/** "2026-10-29" -> "jue, 29 oct" */
export const formatoFechaCorta = (iso) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })

/** "2026-10-29" -> "jueves, 29 de octubre de 2026" */
export const formatoFechaLarga = (iso) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** "2026-10-29T17:10:28" -> "29 oct 2026, 5:10 p. m." */
export const formatoFechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'

/** "17:30:00" -> "5:30 p. m." */
export const formatoHora = (hhmm) => {
  if (!hhmm) return '—'
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
}

/** Horario "5:00 p. m. – 8:30 p. m." (+1 si termina al día siguiente) */
export const horario = (inicio, fin) =>
  `${formatoHora(inicio)} – ${formatoHora(fin)}${fin <= inicio ? ' (+1)' : ''}`

/** "2026-05" -> "may" / "mayo de 2026" */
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

/** Primer y último día del mes (desplazado n meses respecto al actual). */
export const rangoMes = (desplazamiento = 0) => {
  const hoy = new Date()
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento, 1)
  const fin = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento + 1, 0)
  return { desde: fechaISO(inicio), hasta: fechaISO(fin) }
}

const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const UNIDADES = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]

/** "hace 5 minutos", "ayer", "hace 3 meses" */
export function haceCuanto(iso) {
  const segundos = (new Date(iso).getTime() - Date.now()) / 1000
  for (const [unidad, s] of UNIDADES) {
    if (Math.abs(segundos) >= s) return relativo.format(Math.round(segundos / s), unidad)
  }
  return 'justo ahora'
}

const numero2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const numeroH = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 })

/** 1234.5 -> "RD$ 1,234.50" */
export const dinero = (valor, moneda = 'RD$') => `${moneda} ${numero2.format(Number(valor ?? 0))}`

/** 3.5 -> "3.5 h" */
export const horas = (valor) => `${numeroH.format(Number(valor ?? 0))} h`

export const iniciales = (texto = '') =>
  texto.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export const ESTADOS = {
  PENDIENTE: { etiqueta: 'Pendiente', clase: 'estado-pendiente' },
  APROBADA_SUPERVISOR: { etiqueta: 'Aprobada supervisor', clase: 'estado-aprobada-sup' },
  APROBADA: { etiqueta: 'Aprobada', clase: 'estado-aprobada' },
  PAGADA: { etiqueta: 'Pagada', clase: 'estado-pagada' },
  RECHAZADA: { etiqueta: 'Rechazada', clase: 'estado-rechazada' },
  ANULADA: { etiqueta: 'Anulada', clase: 'estado-anulada' },
}

export const TIPOS_DIA = {
  NORMAL: { etiqueta: 'Laborable', clase: '' },
  DESCANSO: { etiqueta: 'Descanso', clase: 'chip-descanso' },
  FERIADO: { etiqueta: 'Feriado', clase: 'chip-feriado' },
}

export const ROLES = {
  EMPLEADO: { etiqueta: 'Empleado', nivel: 1 },
  SUPERVISOR: { etiqueta: 'Supervisor', nivel: 2 },
  RRHH: { etiqueta: 'Recursos Humanos', nivel: 3 },
  ADMIN: { etiqueta: 'Administrador', nivel: 4 },
}

export const ACCIONES_FLUJO = {
  REGISTRAR: 'registró la solicitud',
  CORREGIR: 'corrigió y reenvió la solicitud',
  APROBAR: 'aprobó (supervisor)',
  VALIDAR: 'validó (RRHH)',
  RECHAZAR: 'rechazó la solicitud',
  ANULAR: 'anuló la solicitud',
  PAGAR: 'la incluyó en nómina',
  REABRIR: 'reabrió la nómina',
}

export const DIAS_SEMANA = {
  MONDAY: 'Lunes', TUESDAY: 'Martes', WEDNESDAY: 'Miércoles', THURSDAY: 'Jueves',
  FRIDAY: 'Viernes', SATURDAY: 'Sábado', SUNDAY: 'Domingo',
}
