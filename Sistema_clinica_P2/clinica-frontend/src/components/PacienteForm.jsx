import { pacienteService } from '../api/clinicaService'
import { fechaISO } from '../utils/formato'
import { limpiarNulos, useFormulario } from '../utils/hooks'
import { Alerta, Campo } from './Campo'

const VACIO = {
  cedula: '', nombre: '', apellido: '', fechaNacimiento: '', sexo: '', telefono: '', email: '',
  direccion: '', tipoSangre: '', alergias: '', antecedentes: '', seguroMedico: '', numeroAfiliado: '',
}
const TIPOS_SANGRE = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export default function PacienteForm({ paciente, onGuardado, onCancelar }) {
  const editando = Boolean(paciente?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { ...VACIO, ...limpiarNulos(paciente) },
    (f) => {
      const cuerpo = { ...f, sexo: f.sexo || null, fechaNacimiento: f.fechaNacimiento || null }
      return editando ? pacienteService.actualizar(paciente.id, cuerpo) : pacienteService.crear(cuerpo)
    },
    (guardado) => onGuardado(guardado, editando),
  )

  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>

      <p className="form-seccion">Datos personales</p>
      <div className="fila fila-3">
        <Campo label="Cédula / pasaporte *" error={errores.cedula}>{input('cedula', { autoFocus: true, maxLength: 20, placeholder: '001-0000000-0' })}</Campo>
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 60 })}</Campo>
        <Campo label="Apellido *" error={errores.apellido}>{input('apellido', { maxLength: 60 })}</Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Fecha de nacimiento *" error={errores.fechaNacimiento}>{input('fechaNacimiento', { type: 'date', max: fechaISO() })}</Campo>
        <Campo label="Sexo *" error={errores.sexo}>
          <select name="sexo" value={form.sexo} onChange={cambiar}>
            <option value="">Selecciona…</option>
            <option value="FEMENINO">Femenino</option>
            <option value="MASCULINO">Masculino</option>
          </select>
        </Campo>
        <Campo label="Tipo de sangre" error={errores.tipoSangre}>
          <select name="tipoSangre" value={form.tipoSangre} onChange={cambiar}>
            <option value="">Desconocido</option>
            {TIPOS_SANGRE.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Campo>
      </div>

      <p className="form-seccion">Contacto</p>
      <div className="fila fila-3">
        <Campo label="Teléfono" error={errores.telefono}>{input('telefono', { maxLength: 20, placeholder: '809-000-0000' })}</Campo>
        <Campo label="Email" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
        <Campo label="Dirección" error={errores.direccion}>{input('direccion', { maxLength: 200 })}</Campo>
      </div>

      <p className="form-seccion">Seguro médico</p>
      <div className="fila">
        <Campo label="Aseguradora (ARS)" error={errores.seguroMedico}>{input('seguroMedico', { maxLength: 80, placeholder: 'Sin seguro' })}</Campo>
        <Campo label="Nº de afiliado" error={errores.numeroAfiliado}>{input('numeroAfiliado', { maxLength: 40 })}</Campo>
      </div>

      <p className="form-seccion">Información médica</p>
      <Campo label="Alergias" error={errores.alergias}>
        <textarea name="alergias" rows={2} maxLength={500} value={form.alergias} onChange={cambiar} placeholder="Medicamentos, alimentos… (vacío si no tiene)" />
      </Campo>
      <Campo label="Antecedentes" error={errores.antecedentes}>
        <textarea name="antecedentes" rows={2} maxLength={1000} value={form.antecedentes} onChange={cambiar} placeholder="Enfermedades crónicas, cirugías, antecedentes familiares…" />
      </Campo>

      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>
          {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar paciente'}
        </button>
      </footer>
    </form>
  )
}
