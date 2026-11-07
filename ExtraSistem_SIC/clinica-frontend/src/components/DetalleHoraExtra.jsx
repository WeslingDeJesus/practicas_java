import { useState } from 'react'
import { horaExtraService, leerError } from '../api/servicio'
import { ACCIONES_FLUJO, dinero, formatoFechaHora, formatoFechaLarga, horario, horas, iniciales, ROLES } from '../utils/formato'
import { useDatos, useSesion } from '../utils/hooks'
import { Alerta, Cargando, ErrorCarga } from './Campo'
import HoraExtraForm from './HoraExtraForm'
import Icon from './Icon'
import { EstadoBadge, TipoDiaChip } from './Insignias'
import Modal from './Modal'

const ACCIONES = {
  aprobar: { titulo: 'Aprobar', boton: 'btn-primario', icono: 'check', comentario: 'Comentario (opcional)' },
  rechazar: { titulo: 'Rechazar', boton: 'btn-peligro', icono: 'xCircle', comentario: 'Motivo del rechazo *' },
  anular: { titulo: 'Anular', boton: 'btn-peligro', icono: 'ban', comentario: 'Motivo (opcional)' },
}

/** Modal con el detalle de una solicitud, su historial y las acciones permitidas al usuario. */
export default function DetalleHoraExtra({ id, onClose, onCambio, notificar }) {
  const { config, refrescarPendientes } = useSesion()
  const { datos, error, recargar } = useDatos(() => horaExtraService.obtener(id), [id])
  const [accion, setAccion] = useState(null)
  const [comentario, setComentario] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [corrigiendo, setCorrigiendo] = useState(false)
  const moneda = config?.moneda ?? 'RD$'

  const ejecutar = async () => {
    if (accion === 'rechazar' && !comentario.trim()) {
      setMensaje('Indica el motivo del rechazo')
      return
    }
    setEnviando(true)
    setMensaje('')
    try {
      const r = await horaExtraService[accion](id, comentario.trim() || null)
      notificar(`Solicitud #${id} ${{ aprobar: 'aprobada', rechazar: 'rechazada', anular: 'anulada' }[accion]}`)
      setAccion(null)
      setComentario('')
      onCambio?.(r)
      refrescarPendientes()
      recargar()
    } catch (err) {
      setMensaje(leerError(err).mensaje)
    } finally {
      setEnviando(false)
    }
  }

  if (corrigiendo && datos) {
    return (
      <Modal titulo={`Corregir solicitud #${id}`} subtitulo="Al guardar vuelve a quedar pendiente de aprobación"
        onClose={() => setCorrigiendo(false)} ancho="grande">
        <HoraExtraForm registro={datos.registro} onCancelar={() => setCorrigiendo(false)}
          onGuardado={(r) => { notificar('Solicitud corregida y reenviada'); setCorrigiendo(false); onCambio?.(r); recargar() }} />
      </Modal>
    )
  }

  const h = datos?.registro
  const p = datos?.permisos
  return (
    <Modal titulo={`Solicitud #${id}`} subtitulo={h && `${h.empleado.nombreCompleto} · ${h.empleado.departamento.nombre}`}
      onClose={onClose} ancho="grande">
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!datos && !error && <Cargando />}
      {h && (
        <>
          <div className="detalle-cabecera">
            <EstadoBadge estado={h.estado} />
            <TipoDiaChip tipo={h.tipoDia} />
            {h.periodo && <span className="chip"><Icon name="wallet" size={13} /> {h.periodo.nombre}</span>}
          </div>

          <dl className="ficha-datos detalle-datos">
            <div className="dato"><dt><Icon name="calendar" size={14} /> Fecha</dt><dd className="primera-mayuscula">{formatoFechaLarga(h.fecha)}</dd></div>
            <div className="dato"><dt><Icon name="clock" size={14} /> Horario</dt><dd>{horario(h.horaInicio, h.horaFin)}</dd></div>
            <div className="dato"><dt>Horas</dt><dd className="tabular">{horas(h.horasTotales)} <span className="texto-suave">({horas(h.horasDiurnas)} diurnas · {horas(h.horasNocturnas)} nocturnas)</span></dd></div>
            <div className="dato"><dt>Tarifa por hora</dt><dd className="tabular">{dinero(h.tarifaHora, moneda)}</dd></div>
            <div className="dato"><dt><Icon name="wallet" size={14} /> Monto</dt><dd className="tabular"><strong>{dinero(h.monto, moneda)}</strong></dd></div>
            <div className="dato"><dt>Registrada por</dt><dd>{h.registradoPor} · {formatoFechaHora(h.fechaRegistro)}</dd></div>
          </dl>
          <div className="ficha-antecedentes"><span className="texto-suave">Motivo</span><p>{h.motivo}</p></div>
          {h.excedeLimite && <p className="aviso-limite"><Icon name="alert" size={15} /> {h.avisoLimite}</p>}

          <p className="form-seccion detalle-seccion">Historial de la solicitud</p>
          <ol className="flujo">
            {datos.historial.map((a) => (
              <li key={a.id} className={`flujo-${a.accion.toLowerCase()}`}>
                <span className="avatar avatar-chico">{iniciales(a.nombreUsuario ?? a.usuario)}</span>
                <div>
                  <p><strong>{a.nombreUsuario ?? a.usuario}</strong> <span className="texto-suave">({ROLES[a.rol]?.etiqueta ?? a.rol})</span> {ACCIONES_FLUJO[a.accion]}</p>
                  <time className="texto-suave texto-chico">{formatoFechaHora(a.fecha)}</time>
                  {a.comentario && <p className="flujo-comentario">{a.comentario}</p>}
                </div>
              </li>
            ))}
          </ol>

          {accion ? (
            <div className="accion-panel">
              <Alerta>{mensaje}</Alerta>
              <label className="campo">
                <span>{ACCIONES[accion].comentario}</span>
                <textarea rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} autoFocus />
              </label>
              <footer className="form-acciones">
                <button className="btn btn-secundario" onClick={() => { setAccion(null); setMensaje('') }}>Volver</button>
                <button className={`btn ${ACCIONES[accion].boton}`} onClick={ejecutar} disabled={enviando}>
                  <Icon name={ACCIONES[accion].icono} size={16} /> {enviando ? 'Enviando…' : `Confirmar: ${ACCIONES[accion].titulo.toLowerCase()}`}
                </button>
              </footer>
            </div>
          ) : (
            <footer className="form-acciones">
              {p.anular && <button className="btn btn-secundario" onClick={() => setAccion('anular')}><Icon name="ban" size={16} /> Anular</button>}
              {p.editar && <button className="btn btn-secundario" onClick={() => setCorrigiendo(true)}><Icon name="edit" size={16} /> Corregir</button>}
              {p.rechazar && <button className="btn btn-peligro" onClick={() => setAccion('rechazar')}><Icon name="xCircle" size={16} /> Rechazar</button>}
              {p.aprobar && (
                <button className="btn btn-primario" onClick={() => setAccion('aprobar')}>
                  <Icon name="check" size={16} /> {h.estado === 'APROBADA_SUPERVISOR' ? 'Validar (RRHH)' : 'Aprobar'}
                </button>
              )}
              {!p.anular && !p.editar && !p.rechazar && !p.aprobar && <button className="btn btn-secundario" onClick={onClose}>Cerrar</button>}
            </footer>
          )}
        </>
      )}
    </Modal>
  )
}
