import { citaService } from '../api/clinicaService'
import { fechaISO } from '../utils/formato'
import { numeroONulo, useFormulario } from '../utils/hooks'
import { Alerta, Campo } from './Campo'
import { SelectMedico, SelectPaciente } from './Selectores'

const DURACIONES = [15, 20, 30, 45, 60, 90]

/**
 * Agendar o reprogramar una cita.
 * `cita` = cita existente, o valores iniciales { pacienteId, medicoId, fecha } para una nueva.
 */
export default function CitaForm({ cita, onGuardado, onCancelar }) {
  const editando = Boolean(cita?.id)
  const inicial = editando
    ? {
        pacienteId: cita.paciente.id, medicoId: cita.medico.id,
        fecha: cita.fechaHora.slice(0, 10), hora: cita.fechaHora.slice(11, 16),
        duracionMinutos: cita.duracionMinutos, motivo: cita.motivo ?? '', notas: cita.notas ?? '',
      }
    : {
        pacienteId: cita?.pacienteId ?? '', medicoId: cita?.medicoId ?? '',
        fecha: cita?.fecha ?? fechaISO(), hora: '', duracionMinutos: 30, motivo: '', notas: '',
      }

  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    inicial,
    (f) => {
      const cuerpo = {
        pacienteId: numeroONulo(f.pacienteId),
        medicoId: numeroONulo(f.medicoId),
        fechaHora: f.fecha && f.hora ? `${f.fecha}T${f.hora}` : null,
        duracionMinutos: numeroONulo(f.duracionMinutos),
        motivo: f.motivo,
        notas: f.notas,
      }
      return editando ? citaService.actualizar(cita.id, cuerpo) : citaService.crear(cuerpo)
    },
    (guardada) => onGuardado(guardada, editando),
  )

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <Campo label="Paciente *" error={errores.pacienteId}>
        <SelectPaciente value={form.pacienteId} onChange={cambiar} autoFocus={!form.pacienteId} />
      </Campo>
      <Campo label="Médico *" error={errores.medicoId}>
        <SelectMedico value={form.medicoId} onChange={cambiar} />
      </Campo>
      <div className="fila fila-3">
        <Campo label="Fecha *" error={errores.fechaHora}>
          <input type="date" name="fecha" value={form.fecha} min={editando ? undefined : fechaISO()} onChange={cambiar} />
        </Campo>
        <Campo label="Hora *" error={errores.fechaHora ? ' ' : undefined}>
          <input type="time" name="hora" value={form.hora} step={300} onChange={cambiar} />
        </Campo>
        <Campo label="Duración" error={errores.duracionMinutos}>
          <select name="duracionMinutos" value={form.duracionMinutos} onChange={cambiar}>
            {DURACIONES.map((d) => <option key={d} value={d}>{d} minutos</option>)}
          </select>
        </Campo>
      </div>
      <Campo label="Motivo de la consulta" error={errores.motivo}>
        <input name="motivo" value={form.motivo} onChange={cambiar} maxLength={200} placeholder="Control, dolor de cabeza, resultados…" />
      </Campo>
      <Campo label="Notas internas" error={errores.notas}>
        <textarea name="notas" rows={2} maxLength={500} value={form.notas} onChange={cambiar} placeholder="Traer estudios previos, ayuno…" />
      </Campo>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agendar cita'}
        </button>
      </footer>
    </form>
  )
}
