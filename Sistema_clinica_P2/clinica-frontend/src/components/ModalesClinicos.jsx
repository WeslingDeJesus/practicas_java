import { useCallback } from 'react'
import { nombreCompleto } from '../utils/formato'
import CitaForm from './CitaForm'
import ConsultaForm from './ConsultaForm'
import MedicoForm from './MedicoForm'
import Modal from './Modal'
import PacienteForm from './PacienteForm'
import RecetaForm from './RecetaForm'

/**
 * Formularios en modal compartidos por todas las páginas.
 * modal = { tipo: 'paciente' | 'medico' | 'cita' | 'consulta' | 'receta', ...props } o null.
 * Encadena flujos: "Guardar y emitir receta" en una consulta abre la receta con esa consulta.
 */
export default function ModalesClinicos({ modal, setModal, notificar, onCambio }) {
  const cerrar = useCallback(() => setModal(null), [setModal])
  if (!modal) return null

  const listo = (texto) => {
    notificar(texto)
    onCambio?.()
  }

  switch (modal.tipo) {
    case 'paciente':
      return (
        <Modal titulo={modal.paciente?.id ? 'Editar paciente' : 'Nuevo paciente'} ancho="grande" onClose={cerrar}>
          <PacienteForm
            paciente={modal.paciente} onCancelar={cerrar}
            onGuardado={(p, editado) => { cerrar(); listo(editado ? 'Paciente actualizado' : `${nombreCompleto(p)} registrado`) }}
          />
        </Modal>
      )
    case 'medico':
      return (
        <Modal titulo={modal.medico?.id ? 'Editar médico' : 'Nuevo médico'} onClose={cerrar}>
          <MedicoForm
            medico={modal.medico} onCancelar={cerrar}
            onGuardado={(_, editado) => { cerrar(); listo(editado ? 'Médico actualizado' : 'Médico registrado') }}
          />
        </Modal>
      )
    case 'cita':
      return (
        <Modal titulo={modal.cita?.id ? 'Reprogramar cita' : 'Agendar cita'} onClose={cerrar}>
          <CitaForm
            cita={modal.cita} onCancelar={cerrar}
            onGuardado={(_, editada) => { cerrar(); listo(editada ? 'Cita actualizada' : 'Cita agendada') }}
          />
        </Modal>
      )
    case 'consulta': {
      const paciente = modal.consulta?.paciente ?? modal.cita?.paciente ?? modal.paciente
      return (
        <Modal
          titulo={modal.consulta?.id ? 'Editar consulta' : modal.cita ? 'Atender cita' : 'Nueva consulta'}
          subtitulo={paciente ? `${nombreCompleto(paciente)} · ${paciente.edad} años` : undefined}
          ancho="grande" onClose={cerrar}
        >
          <ConsultaForm
            consulta={modal.consulta} paciente={modal.paciente} cita={modal.cita} onCancelar={cerrar}
            onGuardado={(consulta, { editando, receta }) => {
              listo(editando ? 'Consulta actualizada' : 'Consulta registrada en el historial')
              setModal(receta ? { tipo: 'receta', consulta } : null)
            }}
          />
        </Modal>
      )
    }
    case 'receta':
      return (
        <Modal titulo="Emitir receta" ancho="grande" onClose={cerrar}>
          <RecetaForm
            paciente={modal.paciente} consulta={modal.consulta} onCancelar={cerrar}
            onGuardado={() => listo('Receta emitida')}
          />
        </Modal>
      )
    default:
      return null
  }
}
