import { useCallback, useState } from 'react'
import { citaService, leerError } from '../api/clinicaService'
import { formatoFecha, formatoHora, iniciales, nombreCompleto, nombreMedico } from '../utils/formato'
import { BotonesConfirmar } from './Campo'
import EstadoCita from './EstadoCita'
import Icon from './Icon'
import Modal from './Modal'

/**
 * Lista de citas con las acciones que permite cada estado:
 * confirmar, atender (abre la consulta), reprogramar, cancelar, marcar inasistencia, reactivar, eliminar.
 */
export default function AgendaLista({ citas, setModal, notificar, onCambio, mostrarFecha = false, compacta = false }) {
  const [porEliminar, setPorEliminar] = useState(null)
  const cerrarEliminar = useCallback(() => setPorEliminar(null), [])

  const cambiarEstado = async (cita, estado, texto) => {
    try {
      await citaService.cambiarEstado(cita.id, estado)
      notificar(texto)
      onCambio()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const eliminar = async () => {
    try {
      await citaService.eliminar(porEliminar.id)
      notificar('Cita eliminada')
      onCambio()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorEliminar(null)
    }
  }

  return (
    <>
      <ul className={`agenda ${compacta ? 'compacta' : ''}`}>
        {citas.map((c) => {
          const activa = c.estado === 'PROGRAMADA' || c.estado === 'CONFIRMADA'
          return (
            <li key={c.id} className={`agenda-item ${activa ? '' : 'inactiva'}`}>
              <div className="agenda-hora">
                <strong>{formatoHora(c.fechaHora)}</strong>
                <span className="texto-suave">{mostrarFecha ? formatoFecha(c.fechaHora) : `${c.duracionMinutos} min`}</span>
              </div>
              <div className="agenda-paciente">
                <span className="avatar">{iniciales(c.paciente)}</span>
                <div>
                  <a className="enlace" href={`#/pacientes/${c.paciente.id}`}>{nombreCompleto(c.paciente)}</a>
                  <span className="texto-suave">{c.motivo || 'Sin motivo indicado'}</span>
                </div>
              </div>
              {!compacta && (
                <div className="agenda-medico">
                  <span>{nombreMedico(c.medico)}</span>
                  <span className="texto-suave">{c.medico.especialidad}{c.medico.consultorio ? ` · Cons. ${c.medico.consultorio}` : ''}</span>
                </div>
              )}
              <EstadoCita estado={c.estado} />
              <div className="agenda-acciones">
                {activa && (
                  <button className="btn btn-primario btn-chico" onClick={() => setModal({ tipo: 'consulta', cita: c })}>
                    <Icon name="stethoscope" size={15} /> Atender
                  </button>
                )}
                {c.estado === 'PROGRAMADA' && (
                  <button className="btn-icono" title="Confirmar asistencia" aria-label="Confirmar asistencia"
                    onClick={() => cambiarEstado(c, 'CONFIRMADA', 'Cita confirmada')}>
                    <Icon name="check" size={17} />
                  </button>
                )}
                {activa && (
                  <>
                    <button className="btn-icono" title="Reprogramar" aria-label="Reprogramar" onClick={() => setModal({ tipo: 'cita', cita: c })}>
                      <Icon name="edit" size={17} />
                    </button>
                    <button className="btn-icono" title="No asistió" aria-label="Marcar que no asistió"
                      onClick={() => cambiarEstado(c, 'NO_ASISTIO', 'Marcada como inasistencia')}>
                      <Icon name="userX" size={17} />
                    </button>
                    <button className="btn-icono peligro" title="Cancelar cita" aria-label="Cancelar cita"
                      onClick={() => cambiarEstado(c, 'CANCELADA', 'Cita cancelada')}>
                      <Icon name="ban" size={17} />
                    </button>
                  </>
                )}
                {(c.estado === 'CANCELADA' || c.estado === 'NO_ASISTIO') && (
                  <>
                    <button className="btn-icono" title="Reactivar" aria-label="Reactivar cita"
                      onClick={() => cambiarEstado(c, 'PROGRAMADA', 'Cita reactivada')}>
                      <Icon name="refresh" size={17} />
                    </button>
                    <button className="btn-icono peligro" title="Eliminar" aria-label="Eliminar cita" onClick={() => setPorEliminar(c)}>
                      <Icon name="trash" size={17} />
                    </button>
                  </>
                )}
                {c.estado === 'COMPLETADA' && (
                  <a className="btn-enlace" href={`#/pacientes/${c.paciente.id}`}>Ver historial →</a>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {porEliminar && (
        <Modal titulo="Eliminar cita" onClose={cerrarEliminar}>
          <p className="confirmar">
            ¿Eliminar la cita de <strong>{nombreCompleto(porEliminar.paciente)}</strong> del{' '}
            {formatoFecha(porEliminar.fechaHora)} a las {formatoHora(porEliminar.fechaHora)}? Quedará registrado en la auditoría.
          </p>
          <BotonesConfirmar onCancelar={cerrarEliminar} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
