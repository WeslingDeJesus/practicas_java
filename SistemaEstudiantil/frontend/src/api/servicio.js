import axios from 'axios'

/**
 * Cliente del API Gateway (/api → http://localhost:9000 vía proxy de Vite).
 * Cada grupo de funciones corresponde a un microservicio.
 */
const CLAVE_TOKEN = 'sige-token'

// localStorage puede no estar disponible (modo privado estricto): la sesión vive entonces solo en memoria
let tokenEnMemoria = null
export const leerToken = () => {
  try { return localStorage.getItem(CLAVE_TOKEN) ?? tokenEnMemoria } catch { return tokenEnMemoria }
}
export const guardarToken = (token) => {
  tokenEnMemoria = token
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token)
    else localStorage.removeItem(CLAVE_TOKEN)
  } catch { /* sin almacenamiento */ }
}

const api = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } })

api.interceptors.request.use((config) => {
  const token = leerToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// La app registra qué hacer cuando la sesión expira o hay que cambiar la contraseña temporal
const oyentes = { noAutenticado: () => {}, cambiarPassword: () => {} }
export const alPerderSesion = (fn) => { oyentes.noAutenticado = fn }
export const alExigirCambioPassword = (fn) => { oyentes.cambiarPassword = fn }

api.interceptors.response.use(
  (r) => r,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url ?? ''
    if (status === 401 && !url.includes('/auth/login')) oyentes.noAutenticado()
    if (status === 403 && error.response?.data?.mensaje?.includes('contraseña temporal')) oyentes.cambiarPassword()
    return Promise.reject(error)
  },
)

const datos = (r) => r.data
export const conFiltro = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

const recurso = (ruta) => ({
  listar: (params = {}) => api.get(ruta, { params: conFiltro(params) }).then(datos),
  obtener: (id) => api.get(`${ruta}/${id}`).then(datos),
  crear: (cuerpo) => api.post(ruta, cuerpo).then(datos),
  actualizar: (id, cuerpo) => api.put(`${ruta}/${id}`, cuerpo).then(datos),
  eliminar: (id) => api.delete(`${ruta}/${id}`),
})

// ------------------------------------------------------------------ servicio-auth
export const authService = {
  login: (usuario, password) => api.post('/auth/login', { usuario, password }).then(datos),
  logout: () => api.post('/auth/logout'),
  yo: () => api.get('/auth/yo').then(datos),
  /** Devuelve { token, usuario }: el token nuevo ya no exige cambiar la contraseña. */
  cambiarPassword: (actual, nueva) => api.post('/auth/password', { actual, nueva }).then(datos),
}

export const usuarioService = {
  ...recurso('/usuarios'),
  resumen: () => api.get('/usuarios/resumen').then(datos),
  accesos: (limite = 200) => api.get('/usuarios/accesos', { params: { limite } }).then(datos),
  restablecerPassword: (id) => api.post(`/usuarios/${id}/restablecer-password`).then(datos),
  desbloquear: (id) => api.post(`/usuarios/${id}/desbloquear`).then(datos),
}

// ------------------------------------------------------------------ servicio-academico
const A = '/academico'
export const carreraService = {
  ...recurso(`${A}/carreras`),
  pensum: (id) => api.get(`${A}/carreras/${id}/pensum`).then(datos),
  agregarAlPensum: (id, materiaId, periodoSugerido) => api.post(`${A}/carreras/${id}/pensum`, { materiaId, periodoSugerido }).then(datos),
  quitarDelPensum: (id, materiaId) => api.delete(`${A}/carreras/${id}/pensum/${materiaId}`),
}
export const materiaService = {
  ...recurso(`${A}/materias`),
  agregarPrerrequisito: (id, prerrequisitoId) => api.post(`${A}/materias/${id}/prerrequisitos`, { prerrequisitoId }).then(datos),
  quitarPrerrequisito: (id, prerrequisitoId) => api.delete(`${A}/materias/${id}/prerrequisitos/${prerrequisitoId}`),
}
export const periodoService = {
  ...recurso(`${A}/periodos`),
  actual: () => api.get(`${A}/periodos/actual`).then(datos),
  inscripcion: () => api.get(`${A}/periodos/inscripcion`).then(datos),
  marcarActual: (id) => api.post(`${A}/periodos/${id}/actual`).then(datos),
}
export const estudianteService = {
  ...recurso(`${A}/estudiantes`),
  record: (id) => api.get(`${A}/estudiantes/${id}/record`).then(datos),
  inscripciones: (id, periodoId) => api.get(`${A}/estudiantes/${id}/inscripciones`, { params: conFiltro({ periodoId }) }).then(datos),
  oferta: (id, periodoId) => api.get(`${A}/estudiantes/${id}/oferta`, { params: conFiltro({ periodoId }) }).then(datos),
  cuenta: (id) => api.get(`${A}/estudiantes/${id}/cuenta`).then(datos),
  crearCuenta: (id) => api.post(`${A}/estudiantes/${id}/cuenta`).then(datos),
}
export const docenteService = {
  ...recurso(`${A}/docentes`),
  cuenta: (id) => api.get(`${A}/docentes/${id}/cuenta`).then(datos),
  crearCuenta: (id) => api.post(`${A}/docentes/${id}/cuenta`).then(datos),
}
export const seccionService = {
  ...recurso(`${A}/secciones`),
  estudiantes: (id) => api.get(`${A}/secciones/${id}/estudiantes`).then(datos),
  publicar: (id) => api.post(`${A}/secciones/${id}/publicar`).then(datos),
}
export const inscripcionService = {
  inscribir: (seccionId, estudianteId) => api.post(`${A}/inscripciones`, conFiltro({ seccionId, estudianteId })).then(datos),
  retirar: (id) => api.post(`${A}/inscripciones/${id}/retirar`).then(datos),
}
export const calificacionService = {
  registrar: (inscripcionId, notas) => api.put(`${A}/calificaciones/${inscripcionId}`, notas).then(datos),
}
/** Autoservicio del usuario conectado (estudiante o docente). */
export const miService = {
  perfil: () => api.get(`${A}/mi/perfil`).then(datos),
  resumen: () => api.get(`${A}/mi/resumen`).then(datos),
  inscripciones: (periodoId) => api.get(`${A}/mi/inscripciones`, { params: conFiltro({ periodoId }) }).then(datos),
  record: () => api.get(`${A}/mi/record`).then(datos),
  oferta: (periodoId) => api.get(`${A}/mi/oferta`, { params: conFiltro({ periodoId }) }).then(datos),
  secciones: (periodoId) => api.get(`${A}/mi/secciones`, { params: conFiltro({ periodoId }) }).then(datos),
}
export const resumenService = { admin: () => api.get(`${A}/resumen`).then(datos) }

// ------------------------------------------------------------------ servicio-campus
const C = '/campus'
export const recintoService = {
  ...recurso(`${C}/recintos`),
  cercanos: (lat, lng, limite = 5) => api.get(`${C}/recintos/cercanos`, { params: { lat, lng, limite } }).then(datos),
}
export const edificioService = recurso(`${C}/edificios`)
export const aulaService = recurso(`${C}/aulas`)
export const campusService = {
  resumen: () => api.get(`${C}/resumen`).then(datos),
  geocodificar: (q) => api.get(`${C}/geocodificar`, { params: { q } }).then(datos),
  inversa: (lat, lng) => api.get(`${C}/geocodificar/inversa`, { params: { lat, lng } }).then(datos),
}

// ------------------------------------------------------------------ servicio-comunicaciones
const M = '/comunicaciones'
export const anuncioService = recurso(`${M}/anuncios`)
export const eventoService = {
  ...recurso(`${M}/eventos`),
  proximos: (dias = 60, limite = 20) => api.get(`${M}/eventos/proximos`, { params: { dias, limite } }).then(datos),
}
export const tramiteService = recurso(`${M}/tramites`)
export const faqService = recurso(`${M}/faq`)
export const conocimientoService = {
  buscar: (q, limite = 8) => api.get(`${M}/conocimiento`, { params: { q, limite } }).then(datos),
}

// ------------------------------------------------------------------ servicio-asistente
export const asistenteService = {
  estado: () => api.get('/asistente/estado').then(datos),
  preguntar: (mensaje, conversacionId) => api.post('/asistente/preguntar', conFiltro({ mensaje, conversacionId })).then(datos),
  conversaciones: () => api.get('/asistente/conversaciones').then(datos),
  conversacion: (id) => api.get(`/asistente/conversaciones/${id}`).then(datos),
  eliminar: (id) => api.delete(`/asistente/conversaciones/${id}`),
  valorar: (mensajeId, util) => api.post(`/asistente/mensajes/${mensajeId}/valorar`, { util }),
  estadisticas: () => api.get('/asistente/estadisticas').then(datos),
}

/** Convierte un error de Axios en { mensaje, errores } legible. */
export function leerError(error) {
  const data = error.response?.data
  if (data?.mensaje) return { mensaje: data.mensaje, errores: data.errores ?? {} }
  if (!error.response) return { mensaje: 'No se pudo conectar con el servidor', errores: {} }
  if (error.response.status === 503 || error.response.status === 502) {
    return { mensaje: 'Uno de los servicios no está disponible. Revisa que todos los microservicios estén en marcha', errores: {} }
  }
  return { mensaje: 'Ocurrió un error inesperado', errores: {} }
}
