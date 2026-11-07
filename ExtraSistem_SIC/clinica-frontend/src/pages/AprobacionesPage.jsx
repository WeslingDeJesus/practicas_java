import { useState } from 'react'
import { horaExtraService, leerError } from '../api/servicio'
import { Alerta, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import DetalleHoraExtra from '../components/DetalleHoraExtra'
import Icon from '../components/Icon'
import { TipoDiaChip } from '../components/Insignias'
import Modal from '../components/Modal'
import { dinero, formatoFecha, horario, horas } from '../utils/formato'
import { NIVEL, useDatos, useSesion } from '../utils/hooks'

/** Bandeja de solicitudes en las que el usuario puede decidir, con aprobación/rechazo en lote. */
export default function AprobacionesPage({ notificar }) {
  const { config, puede, refrescarPendientes } = useSesion()
  const { datos: lista, error, recargar } = useDatos(() => horaExtraService.porAprobar(), [])
  const [seleccion, setSeleccion] = useState(new Set())
  const [detalle, setDetalle] = useState(null)
  const [lote, setLote] = useState(null) // 'aprobar' | 'rechazar'
  const [comentario, setComentario] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  const moneda = config?.moneda ?? 'RD$'

  const alternar = (id) => setSeleccion((s) => {
    const n = new Set(s)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })
  const todas = lista?.length > 0 && seleccion.size === lista.length
  const elegidas = lista?.filter((h) => seleccion.has(h.id)) ?? []

  const actualizar = () => { setSeleccion(new Set()); recargar(); refrescarPendientes() }

  const ejecutarLote = async () => {
    if (lote === 'rechazar' && !comentario.trim()) {
      setMensaje('Indica el motivo del rechazo')
      return
    }
    setEnviando(true)
    setMensaje('')
    try {
      const ids = [...seleccion]
      const r = lote === 'aprobar'
        ? await horaExtraService.aprobarLote(ids, comentario.trim() || null)
        : await horaExtraService.rechazarLote(ids, comentario.trim())
      notificar(`${r.procesadas} ${r.procesadas === 1 ? 'solicitud' : 'solicitudes'} ${lote === 'aprobar' ? 'aprobadas' : 'rechazadas'}`
        + (r.errores.length ? ` · ${r.errores.length} con error` : ''), r.errores.length ? 'error' : 'ok')
      if (r.errores.length) setMensaje(r.errores.join('\n'))
      else { setLote(null); setComentario('') }
      actualizar()
    } catch (err) {
      setMensaje(leerError(err).mensaje)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Aprobaciones</h1>
          <p className="texto-suave">
            {puede(NIVEL.RRHH)
              ? 'Validación final de RRHH y solicitudes sin aprobar de cualquier departamento'
              : 'Solicitudes de los departamentos que supervisas'}
          </p>
        </div>
        {seleccion.size > 0 && (
          <div className="cabecera-acciones">
            <button className="btn btn-secundario" onClick={() => { setLote('rechazar'); setMensaje('') }}><Icon name="xCircle" size={17} /> Rechazar ({seleccion.size})</button>
            <button className="btn btn-primario" onClick={() => { setLote('aprobar'); setMensaje('') }}><Icon name="check" size={17} /> Aprobar ({seleccion.size})</button>
          </div>
        )}
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!lista && !error && <Cargando />}
      {lista?.length === 0 && <Vacio icono="checkCircle">No tienes solicitudes por aprobar. ¡Todo al día!</Vacio>}

      {lista?.length > 0 && (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th className="col-check">
                  <input type="checkbox" checked={todas} aria-label="Seleccionar todas"
                    onChange={() => setSeleccion(todas ? new Set() : new Set(lista.map((h) => h.id)))} />
                </th>
                <th>Empleado</th>
                <th>Fecha y horario</th>
                <th>Horas</th>
                <th className="derecha">Monto</th>
                <th>Etapa</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {lista.map((h) => (
                <tr key={h.id} className={seleccion.has(h.id) ? 'fila-seleccionada' : ''}>
                  <td className="col-check">
                    <input type="checkbox" checked={seleccion.has(h.id)} onChange={() => alternar(h.id)} aria-label={`Seleccionar solicitud ${h.id}`} />
                  </td>
                  <td>
                    <span className="celda-doble">
                      <strong>{h.empleado.nombreCompleto}</strong>
                      <span className="texto-suave">{h.empleado.departamento.nombre} · {h.motivo}</span>
                    </span>
                  </td>
                  <td data-label="Fecha">
                    <span className="celda-doble tabular">
                      {formatoFecha(h.fecha)}
                      <span className="texto-suave">{horario(h.horaInicio, h.horaFin)}</span>
                    </span>
                  </td>
                  <td data-label="Horas">
                    <span className="tabular">{horas(h.horasTotales)}</span> <TipoDiaChip tipo={h.tipoDia} />
                    {h.excedeLimite && <span className="icono-aviso" title={h.avisoLimite}><Icon name="alert" size={15} /></span>}
                  </td>
                  <td data-label="Monto" className="tabular derecha">{dinero(h.monto, moneda)}</td>
                  <td data-label="Etapa">
                    <span className={`badge ${h.estado === 'PENDIENTE' ? 'estado-pendiente' : 'estado-aprobada-sup'}`}>
                      {h.estado === 'PENDIENTE' ? 'Aprobación supervisor' : 'Validación RRHH'}
                    </span>
                  </td>
                  <td className="acciones">
                    <button className="btn btn-secundario btn-chico" onClick={() => setDetalle(h.id)}>Revisar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lote && (
        <Modal titulo={lote === 'aprobar' ? 'Aprobar solicitudes' : 'Rechazar solicitudes'} onClose={() => setLote(null)}
          subtitulo={`${elegidas.length} seleccionadas · ${horas(elegidas.reduce((s, h) => s + h.horasTotales, 0))} · ${dinero(elegidas.reduce((s, h) => s + Number(h.monto), 0), moneda)}`}>
          <div className="form">
            <Alerta>{mensaje && <span className="pre-linea">{mensaje}</span>}</Alerta>
            <label className="campo">
              <span>{lote === 'aprobar' ? 'Comentario (opcional)' : 'Motivo del rechazo *'}</span>
              <textarea rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} autoFocus />
            </label>
          </div>
          <footer className="form-acciones">
            <button className="btn btn-secundario" onClick={() => setLote(null)}>Cancelar</button>
            <button className={`btn ${lote === 'aprobar' ? 'btn-primario' : 'btn-peligro'}`} onClick={ejecutarLote} disabled={enviando}>
              <Icon name={lote === 'aprobar' ? 'check' : 'xCircle'} size={16} /> {enviando ? 'Procesando…' : lote === 'aprobar' ? 'Aprobar' : 'Rechazar'}
            </button>
          </footer>
        </Modal>
      )}
      {detalle && <DetalleHoraExtra id={detalle} onClose={() => setDetalle(null)} onCambio={actualizar} notificar={notificar} />}
    </>
  )
}
