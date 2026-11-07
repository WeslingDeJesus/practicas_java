import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { leerError } from '../api/servicio'

/** Sesión: { usuario, config, puede(nivel), cerrarSesion, actualizarUsuario } */
export const SesionContext = createContext(null)
export const useSesion = () => useContext(SesionContext)

/** Niveles: 1 empleado, 2 supervisor, 3 RRHH, 4 administrador. */
export const NIVEL = { EMPLEADO: 1, SUPERVISOR: 2, RRHH: 3, ADMIN: 4 }

/**
 * Carga datos de forma asíncrona y vuelve a cargarlos cuando cambian las dependencias.
 * Devuelve { datos, error, cargando, recargar }.
 */
export function useDatos(cargar, deps) {
  const [estado, setEstado] = useState({ datos: null, error: '', cargando: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    Promise.resolve()
      .then(() => { if (vigente) setEstado((e) => ({ ...e, cargando: true })) })
      .then(cargar)
      .then((datos) => { if (vigente) setEstado({ datos, error: '', cargando: false }) })
      .catch((err) => { if (vigente) setEstado((e) => ({ ...e, error: leerError(err).mensaje, cargando: false })) })
    return () => { vigente = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  return { ...estado, recargar }
}

/**
 * Estado de un formulario + envío al API con los errores de validación del backend.
 * `guardar(form)` debe devolver una promesa con el registro guardado.
 */
export function useFormulario(inicial, guardar, onGuardado) {
  const [form, setForm] = useState(inicial)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)

  const asignar = useCallback((name, value) => {
    setForm((f) => ({ ...f, [name]: value }))
    setErrores((er) => ({ ...er, [name]: undefined }))
  }, [])

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target
    asignar(name, type === 'checkbox' ? checked : value)
  }

  const enviar = async (e, extra) => {
    e?.preventDefault()
    setGuardando(true)
    setMensaje('')
    try {
      const guardado = await guardar(form)
      onGuardado(guardado, extra)
    } catch (err) {
      const { mensaje, errores } = leerError(err)
      setMensaje(mensaje)
      setErrores(errores)
    } finally {
      setGuardando(false)
    }
  }

  return { form, setForm, asignar, cambiar, errores, setErrores, mensaje, setMensaje, guardando, enviar }
}

/** Debounce simple para búsquedas y cálculos en vivo. */
export function useRetardo(valor, ms = 250) {
  const [retrasado, setRetrasado] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setRetrasado(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return retrasado
}

/** Convierte "" en null y textos numéricos en números antes de enviar al API. */
export const numeroONulo = (v) => (v === '' || v == null ? null : Number(v))

/** Los inputs controlados no aceptan null: los convierte en "". */
export const limpiarNulos = (obj) =>
  Object.fromEntries(Object.entries(obj ?? {}).map(([k, v]) => [k, v ?? '']))

/** "17:00:00" -> "17:00" para los <input type="time"> */
export const horaInput = (h) => (h ? h.slice(0, 5) : '')

/** Abre el reporte imprimible en una pestaña nueva con los mismos filtros. */
export const abrirReporteImpreso = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString()
  window.open(`#/imprimir/reporte?${q}`, '_blank', 'noopener')
}
