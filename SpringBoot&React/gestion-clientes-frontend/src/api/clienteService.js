import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export const clienteService = {
  listar: (q) => api.get('/clientes', { params: q ? { q } : {} }).then((r) => r.data),
  obtener: (id) => api.get(`/clientes/${id}`).then((r) => r.data),
  crear: (cliente) => api.post('/clientes', cliente).then((r) => r.data),
  actualizar: (id, cliente) => api.put(`/clientes/${id}`, cliente).then((r) => r.data),
  eliminar: (id) => api.delete(`/clientes/${id}`),
}

export const auditoriaService = {
  listar: (accion) => api.get('/auditoria', { params: accion ? { accion } : {} }).then((r) => r.data),
}

export const reporteService = {
  resumen: () => api.get('/reportes/resumen').then((r) => r.data),
  urlCsvClientes: '/api/reportes/clientes.csv',
}

/** Convierte un error de Axios en { mensaje, errores } legible. */
export function leerError(error) {
  const data = error.response?.data
  if (data?.mensaje) return { mensaje: data.mensaje, errores: data.errores ?? {} }
  if (!error.response) return { mensaje: 'No se pudo conectar con el servidor', errores: {} }
  return { mensaje: 'Ocurrió un error inesperado', errores: {} }
}
