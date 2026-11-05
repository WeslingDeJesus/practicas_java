import { consultaService } from '../api/clinicaService'
import { imc, nombreCompleto } from '../utils/formato'
import { numeroONulo, useFormulario } from '../utils/hooks'
import { Alerta, Campo } from './Campo'
import { SelectMedico, SelectPaciente } from './Selectores'

const TEXTOS = ['motivo', 'sintomas', 'examenFisico', 'diagnostico', 'tratamiento', 'observaciones', 'presionArterial']
const NUMEROS = ['temperatura', 'frecuenciaCardiaca', 'pesoKg', 'alturaCm']

/**
 * Registrar o corregir una consulta (entrada del historial clínico).
 * - Editar: `consulta` existente.
 * - Nueva: `paciente` (opcional, fijo), `cita` (opcional: se marcará como atendida), `medicoId`.
 * onGuardado(consulta, { receta }) — `receta` = true si eligió "Guardar y emitir receta".
 */
export default function ConsultaForm({ consulta, paciente, cita, onGuardado, onCancelar }) {
  const editando = Boolean(consulta?.id)
  const pacienteFijo = consulta?.paciente ?? cita?.paciente ?? paciente
  const inicial = {
    pacienteId: pacienteFijo?.id ?? '',
    medicoId: consulta?.medico.id ?? cita?.medico.id ?? '',
    motivo: consulta?.motivo ?? cita?.motivo ?? '',
    ...Object.fromEntries([...TEXTOS.filter((t) => t !== 'motivo'), ...NUMEROS].map((k) => [k, consulta?.[k] ?? ''])),
  }

  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    inicial,
    (f) => {
      const cuerpo = {
        pacienteId: numeroONulo(f.pacienteId),
        medicoId: numeroONulo(f.medicoId),
        citaId: cita?.id ?? consulta?.citaId ?? null,
        ...Object.fromEntries(TEXTOS.map((k) => [k, f[k]])),
        ...Object.fromEntries(NUMEROS.map((k) => [k, numeroONulo(f[k])])),
      }
      return editando ? consultaService.actualizar(consulta.id, cuerpo) : consultaService.crear(cuerpo)
    },
    (guardada, extra) => onGuardado(guardada, { editando, ...extra }),
  )

  const indice = imc(Number(form.pesoKg), Number(form.alturaCm))
  const texto = (name, label, rows = 2, props = {}) => (
    <Campo label={label} error={errores[name]}>
      <textarea name={name} rows={rows} value={form[name]} onChange={cambiar} {...props} />
    </Campo>
  )
  const vital = (name, label, props) => (
    <Campo label={label} error={errores[name]}>
      <input name={name} value={form[name]} onChange={cambiar} inputMode="decimal" {...props} />
    </Campo>
  )

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>

      <div className="fila">
        <Campo label="Paciente *" error={errores.pacienteId}>
          {pacienteFijo
            ? <input value={nombreCompleto(pacienteFijo)} disabled />
            : <SelectPaciente value={form.pacienteId} onChange={cambiar} autoFocus />}
        </Campo>
        <Campo label="Médico *" error={errores.medicoId}>
          <SelectMedico value={form.medicoId} onChange={cambiar} />
        </Campo>
      </div>
      {pacienteFijo?.alergias && (
        <p className="aviso-alergia"><strong>Alergias:</strong> {pacienteFijo.alergias}</p>
      )}

      <p className="form-seccion">Signos vitales</p>
      <div className="fila fila-5">
        {vital('presionArterial', 'Presión (mmHg)', { placeholder: '120/80', maxLength: 7, inputMode: 'text' })}
        {vital('temperatura', 'Temp. (°C)', { type: 'number', step: 0.1, placeholder: '36.5' })}
        {vital('frecuenciaCardiaca', 'Pulso (lpm)', { type: 'number', placeholder: '72' })}
        {vital('pesoKg', 'Peso (kg)', { type: 'number', step: 0.1 })}
        {vital('alturaCm', 'Altura (cm)', { type: 'number', step: 0.5 })}
      </div>
      {indice && <p className="texto-suave nota-imc">IMC: <strong>{indice}</strong></p>}

      <p className="form-seccion">Evaluación</p>
      <Campo label="Motivo de consulta *" error={errores.motivo}>
        <input name="motivo" value={form.motivo} onChange={cambiar} maxLength={300} autoFocus={Boolean(pacienteFijo)} />
      </Campo>
      <div className="fila">
        {texto('sintomas', 'Síntomas', 3, { maxLength: 1000 })}
        {texto('examenFisico', 'Examen físico', 3, { maxLength: 1000 })}
      </div>
      <Campo label="Diagnóstico *" error={errores.diagnostico}>
        <input name="diagnostico" value={form.diagnostico} onChange={cambiar} maxLength={500} />
      </Campo>
      <div className="fila">
        {texto('tratamiento', 'Tratamiento / plan', 3, { maxLength: 1000 })}
        {texto('observaciones', 'Observaciones', 3, { maxLength: 1000 })}
      </div>

      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        {!editando && (
          <button type="button" className="btn btn-secundario" disabled={guardando} onClick={(e) => enviar(e, { receta: true })}>
            Guardar y emitir receta
          </button>
        )}
        <button type="submit" className="btn btn-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar consulta'}
        </button>
      </footer>
    </form>
  )
}
