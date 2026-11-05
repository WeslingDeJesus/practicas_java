import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

const datos = (r) => r.data
const conFiltro = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

/** CRUD estándar para un recurso REST. */
const recurso = (ruta) => ({
  listar: (params = {}) => api.get(ruta, { params: conFiltro(params) }).then(datos),
  obtener: (id) => api.get(`${ruta}/${id}`).then(datos),
  crear: (cuerpo) => api.post(ruta, cuerpo).then(datos),
  actualizar: (id, cuerpo) => api.put(`${ruta}/${id}`, cuerpo).then(datos),
  eliminar: (id) => api.delete(`${ruta}/${id}`),
})

export const pacienteService = {
  ...recurso('/pacientes'),
  historial: (id) => api.get(`/pacientes/${id}/historial`).then(datos),
}

export const medicoService = recurso('/medicos')

export const citaService = {
  ...recurso('/citas'),
  cambiarEstado: (id, estado) => api.patch(`/citas/${id}/estado`, { estado }).then(datos),
}

export const consultaService = recurso('/consultas')

export const recetaService = recurso('/recetas')

export const auditoriaService = {
  listar: (modulo) => api.get('/auditoria', { params: conFiltro({ modulo }) }).then(datos),
}

export const reporteService = {
  resumen: () => api.get('/reportes/resumen').then(datos),
  urlCsvPacientes: '/api/reportes/pacientes.csv',
}

export const clinicaService = {
  datos: () => api.get('/clinica').then(datos),
}

/** Convierte un error de Axios en { mensaje, errores } legible. */
export function leerError(error) {
  const data = error.response?.data
  if (data?.mensaje) return { mensaje: data.mensaje, errores: data.errores ?? {} }
  if (!error.response) return { mensaje: 'No se pudo conectar con el servidor', errores: {} }
  return { mensaje: 'Ocurrió un error inesperado', errores: {} }
}
