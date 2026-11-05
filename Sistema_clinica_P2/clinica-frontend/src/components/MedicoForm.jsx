import { medicoService } from '../api/clinicaService'
import { limpiarNulos, useFormulario } from '../utils/hooks'
import { Alerta, Campo } from './Campo'

const VACIO = {
  nombre: '', apellido: '', especialidad: '', exequatur: '', telefono: '', email: '',
  consultorio: '', horario: '', activo: true,
}
const ESPECIALIDADES = [
  'Medicina General', 'Cardiología', 'Pediatría', 'Ginecología', 'Dermatología', 'Ortopedia',
  'Neurología', 'Gastroenterología', 'Endocrinología', 'Oftalmología', 'Otorrinolaringología', 'Psiquiatría', 'Urología',
]

export default function MedicoForm({ medico, onGuardado, onCancelar }) {
  const editando = Boolean(medico?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { ...VACIO, ...limpiarNulos(medico), activo: medico?.activo ?? true },
    (f) => (editando ? medicoService.actualizar(medico.id, f) : medicoService.crear(f)),
    (guardado) => onGuardado(guardado, editando),
  )

  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { autoFocus: true, maxLength: 60 })}</Campo>
        <Campo label="Apellido *" error={errores.apellido}>{input('apellido', { maxLength: 60 })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Especialidad *" error={errores.especialidad}>
          {input('especialidad', { maxLength: 80, list: 'especialidades' })}
          <datalist id="especialidades">{ESPECIALIDADES.map((e) => <option key={e} value={e} />)}</datalist>
        </Campo>
        <Campo label="Exequátur *" error={errores.exequatur}>{input('exequatur', { maxLength: 30, placeholder: 'EXQ-00000' })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Teléfono" error={errores.telefono}>{input('telefono', { maxLength: 20 })}</Campo>
        <Campo label="Email" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Consultorio" error={errores.consultorio}>{input('consultorio', { maxLength: 30, placeholder: '101' })}</Campo>
        <Campo label="Horario" error={errores.horario}>{input('horario', { maxLength: 100, placeholder: 'Lun a Vie 8:00 a 12:00' })}</Campo>
      </div>
      <label className="interruptor">
        <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" />
        <span>
          <strong>Activo</strong>
          <small className="texto-suave">Los médicos inactivos no reciben citas ni emiten recetas</small>
        </span>
      </label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar médico'}
        </button>
      </footer>
    </form>
  )
}
