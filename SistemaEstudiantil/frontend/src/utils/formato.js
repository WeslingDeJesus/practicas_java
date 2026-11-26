const LOCALE = 'es-DO'

/** Institución de demostración (ficticia). */
export const INSTITUCION = 'Universidad del Valle Dorado'

const fechaLocal = (iso) => new Date(`${String(iso).slice(0, 10)}T00:00:00`)

/** "2026-10-29" -> "29 oct 2026" */
export const formatoFecha = (iso) =>
  iso ? fechaLocal(iso).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

/** "2026-10-29" -> "jue, 29 oct" */
export const formatoFechaCorta = (iso) =>
  iso ? fechaLocal(iso).toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }) : '—'

/** "2026-10-29" -> "jueves, 29 de octubre de 2026" */
export const formatoFechaLarga = (iso) =>
  fechaLocal(iso).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** "2026-10-29T17:10:28" -> "29 oct 2026, 5:10 p. m." */
export const formatoFechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'

/** "17:30:00" -> "5:30 p. m." */
export const formatoHora = (hhmm) => {
  if (!hhmm) return '—'
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
}

export const horario = (inicio, fin) => `${formatoHora(inicio)} – ${formatoHora(fin)}`

/** Fecha local en formato ISO "2026-11-05" (sin el desfase de toISOString). */
export const fechaISO = (fecha = new Date()) => {
  const f = new Date(fecha)
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`
}

/** "2026-05" -> "may" / "mayo de 2026" (lo usa GraficoMeses) */
export const nombreMes = (yyyyMm, largo = false) =>
  new Date(`${yyyyMm}-01T00:00:00`).toLocaleDateString(LOCALE, largo ? { month: 'long', year: 'numeric' } : { month: 'short' })

const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const UNIDADES = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]

/** "hace 5 minutos", "ayer", "en 3 días" */
export function haceCuanto(iso) {
  const segundos = (new Date(iso).getTime() - Date.now()) / 1000
  for (const [unidad, s] of UNIDADES) {
    if (Math.abs(segundos) >= s) return relativo.format(Math.round(segundos / s), unidad)
  }
  return 'justo ahora'
}

const numero2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const numeroN = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 })

export const dinero = (valor) => `RD$ ${numero2.format(Number(valor ?? 0))}`
export const numero = (valor) => (valor == null ? '—' : numeroN.format(Number(valor)))
export const indice = (valor) => (valor == null ? '—' : Number(valor).toFixed(2))

export const iniciales = (texto = '') =>
  texto.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

// ------------------------------------------------------------------ catálogos
export const ROLES = {
  ESTUDIANTE: { etiqueta: 'Estudiante', clase: '' },
  DOCENTE: { etiqueta: 'Docente', clase: 'rol-supervisor' },
  ADMIN: { etiqueta: 'Administrador', clase: 'rol-admin' },
}

export const DIAS = [
  { id: 'LU', corto: 'Lun', largo: 'Lunes' },
  { id: 'MA', corto: 'Mar', largo: 'Martes' },
  { id: 'MI', corto: 'Mié', largo: 'Miércoles' },
  { id: 'JU', corto: 'Jue', largo: 'Jueves' },
  { id: 'VI', corto: 'Vie', largo: 'Viernes' },
  { id: 'SA', corto: 'Sáb', largo: 'Sábado' },
]
/** "LU,MI" -> "Lun y Mié" */
export const diasTexto = (dias = '') => {
  const nombres = dias.split(',').filter(Boolean).map((d) => DIAS.find((x) => x.id === d)?.corto ?? d)
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0] ?? ''
}

export const ESTADOS_ESTUDIANTE = {
  ACTIVO: { etiqueta: 'Activo', clase: 'estado-aprobada' },
  INACTIVO: { etiqueta: 'Inactivo', clase: 'estado-anulada' },
  SUSPENDIDO: { etiqueta: 'Suspendido', clase: 'estado-rechazada' },
  GRADUADO: { etiqueta: 'Graduado', clase: 'estado-pagada' },
  RETIRADO: { etiqueta: 'Retirado', clase: 'estado-anulada' },
}

export const ESTADOS_PERIODO = {
  PLANIFICADO: { etiqueta: 'Planificado', clase: 'estado-anulada' },
  INSCRIPCION: { etiqueta: 'Inscripción abierta', clase: 'estado-pendiente' },
  EN_CURSO: { etiqueta: 'En curso', clase: 'estado-aprobada' },
  CERRADO: { etiqueta: 'Cerrado', clase: 'estado-pagada' },
}

export const ESTADOS_SECCION = {
  ABIERTA: { etiqueta: 'Abierta', clase: 'estado-aprobada' },
  CERRADA: { etiqueta: 'Cerrada', clase: 'estado-pagada' },
  CANCELADA: { etiqueta: 'Cancelada', clase: 'estado-rechazada' },
}

export const SITUACIONES = {
  APROBADA: { etiqueta: 'Aprobada', clase: 'estado-aprobada' },
  REPROBADA: { etiqueta: 'Reprobada', clase: 'estado-rechazada' },
  EN_CURSO: { etiqueta: 'En curso', clase: 'estado-pendiente' },
  RETIRADA: { etiqueta: 'Retirada', clase: 'estado-anulada' },
  INSCRITA: { etiqueta: 'Inscrita', clase: 'estado-aprobada' },
}

export const MODALIDADES = { PRESENCIAL: 'Presencial', HIBRIDA: 'Híbrida', VIRTUAL: 'Virtual' }

export const TIPOS_AULA = { AULA: 'Aula', LABORATORIO: 'Laboratorio', AUDITORIO: 'Auditorio', TALLER: 'Taller', SALA: 'Sala' }

export const CATEGORIAS_ANUNCIO = {
  GENERAL: 'General', ACADEMICO: 'Académico', ADMINISTRATIVO: 'Administrativo',
  FINANCIERO: 'Financiero', EVENTO: 'Evento', URGENTE: 'Urgente',
}
export const AUDIENCIAS = { TODOS: 'Todos', ESTUDIANTES: 'Estudiantes', DOCENTES: 'Docentes' }

export const TIPOS_EVENTO = {
  INSCRIPCION: { etiqueta: 'Inscripción', color: '#0f6b63' },
  CLASES: { etiqueta: 'Clases', color: '#2563eb' },
  EXAMENES: { etiqueta: 'Exámenes', color: '#7c3aed' },
  RETIRO: { etiqueta: 'Retiro', color: '#b45309' },
  FERIADO: { etiqueta: 'Feriado', color: '#dc2626' },
  PAGOS: { etiqueta: 'Pagos', color: '#0891b2' },
  GRADUACION: { etiqueta: 'Graduación', color: '#c2410c' },
  ACTIVIDAD: { etiqueta: 'Actividad', color: '#4b5563' },
}

export const CATEGORIAS_TRAMITE = {
  REGISTRO: 'Registro', ACADEMICO: 'Académico', FINANZAS: 'Finanzas',
  BIENESTAR: 'Bienestar', GRADUACION: 'Graduación', TECNOLOGIA: 'Tecnología',
}
export const MODALIDADES_TRAMITE = { PRESENCIAL: 'Presencial', EN_LINEA: 'En línea', MIXTA: 'Presencial o en línea' }

/** Color del literal para las notas. */
export const claseLiteral = (literal) =>
  ({ A: 'literal-a', B: 'literal-b', C: 'literal-c', D: 'literal-d', F: 'literal-f', R: 'literal-r' })[literal] ?? ''
