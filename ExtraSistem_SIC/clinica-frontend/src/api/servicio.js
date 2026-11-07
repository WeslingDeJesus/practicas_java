import axios from 'axios'

const CLAVE_TOKEN = 'extrasistem-token'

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

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = leerToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// La app registra aquí qué hacer cuando la sesión expira o hay que cambiar la contraseña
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

export const authService = {
  login: (usuario, password) => api.post('/auth/login', { usuario, password }).then(datos),
  logout: () => api.post('/auth/logout'),
  yo: () => api.get('/auth/yo').then(datos),
  cambiarPassword: (actual, nueva) => api.post('/auth/password', { actual, nueva }).then(datos),
}

export const horaExtraService = {
  ...recurso('/horas-extra'),
  porAprobar: () => api.get('/horas-extra/por-aprobar').then(datos),
  calcular: (cuerpo, id) => api.post('/horas-extra/calcular', cuerpo, { params: conFiltro({ id }) }).then(datos),
  aprobar: (id, comentario) => api.post(`/horas-extra/${id}/aprobar`, { comentario }).then(datos),
  rechazar: (id, comentario) => api.post(`/horas-extra/${id}/rechazar`, { comentario }).then(datos),
  anular: (id, comentario) => api.post(`/horas-extra/${id}/anular`, { comentario }).then(datos),
  aprobarLote: (ids, comentario) => api.post('/horas-extra/aprobar-lote', { ids, comentario }).then(datos),
  rechazarLote: (ids, comentario) => api.post('/horas-extra/rechazar-lote', { ids, comentario }).then(datos),
}

export const empleadoService = recurso('/empleados')
export const departamentoService = recurso('/departamentos')
export const feriadoService = recurso('/feriados')

export const periodoService = {
  ...recurso('/periodos'),
  resumen: (id) => api.get(`/periodos/${id}/resumen`).then(datos),
  cerrar: (id) => api.post(`/periodos/${id}/cerrar`).then(datos),
  reabrir: (id, comentario) => api.post(`/periodos/${id}/reabrir`, { comentario }).then(datos),
}

export const usuarioService = {
  ...recurso('/usuarios'),
  restablecerPassword: (id) => api.post(`/usuarios/${id}/restablecer-password`).then(datos),
  desbloquear: (id) => api.post(`/usuarios/${id}/desbloquear`).then(datos),
}

export const configuracionService = {
  obtener: () => api.get('/configuracion').then(datos),
  actualizar: (cuerpo) => api.put('/configuracion', cuerpo).then(datos),
}

export const auditoriaService = {
  listar: (modulo) => api.get('/auditoria', { params: conFiltro({ modulo }) }).then(datos),
}

export const reporteService = {
  resumen: () => api.get('/reportes/resumen').then(datos),
  horas: (params) => api.get('/reportes/horas', { params: conFiltro(params) }).then(datos),
  /** Descarga el CSV con el token de la sesión (un enlace normal no lo enviaría). */
  descargarCsv: async (params, contenido) => {
    const r = await api.get('/reportes/horas.csv', { params: conFiltro({ ...params, contenido }), responseType: 'blob' })
    const nombre = /filename="([^"]+)"/.exec(r.headers['content-disposition'] ?? '')?.[1] ?? 'reporte.csv'
    const url = URL.createObjectURL(r.data)
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },
}

/** Convierte un error de Axios en { mensaje, errores } legible. */
export async function leerErrorAsync(error) {
  // Las descargas (blob) traen el error JSON dentro de un Blob
  if (error.response?.data instanceof Blob) {
    try { return leerError({ response: { data: JSON.parse(await error.response.data.text()) } }) } catch { /* no es JSON */ }
  }
  return leerError(error)
}

export function leerError(error) {
  const data = error.response?.data
  if (data?.mensaje) return { mensaje: data.mensaje, errores: data.errores ?? {} }
  if (!error.response) return { mensaje: 'No se pudo conectar con el servidor', errores: {} }
  return { mensaje: 'Ocurrió un error inesperado', errores: {} }
}
