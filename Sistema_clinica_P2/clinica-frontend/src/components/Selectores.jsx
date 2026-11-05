import { medicoService, pacienteService } from '../api/clinicaService'
import { nombreMedico } from '../utils/formato'
import { useDatos } from '../utils/hooks'

/** <select> con todos los pacientes (ordenados por apellido). */
export function SelectPaciente({ value, onChange, name = 'pacienteId', disabled, autoFocus }) {
  const { datos } = useDatos(() => pacienteService.listar(), [])
  const pacientes = [...(datos ?? [])].sort((a, b) => `${a.apellido}${a.nombre}`.localeCompare(`${b.apellido}${b.nombre}`))
  return (
    <select name={name} value={value ?? ''} onChange={onChange} disabled={disabled} autoFocus={autoFocus}>
      <option value="">{datos ? 'Selecciona un paciente…' : 'Cargando…'}</option>
      {pacientes.map((p) => (
        <option key={p.id} value={p.id}>{p.apellido}, {p.nombre} · {p.cedula}</option>
      ))}
    </select>
  )
}

/** <select> de médicos. Con `soloActivos` oculta los inactivos (salvo el seleccionado). */
export function SelectMedico({ value, onChange, name = 'medicoId', soloActivos = true, disabled, vacio = 'Selecciona un médico…' }) {
  const { datos } = useDatos(() => medicoService.listar(), [])
  const medicos = (datos ?? []).filter((m) => !soloActivos || m.activo || String(m.id) === String(value))
  return (
    <select name={name} value={value ?? ''} onChange={onChange} disabled={disabled}>
      <option value="">{datos ? vacio : 'Cargando…'}</option>
      {medicos.map((m) => (
        <option key={m.id} value={m.id}>
          {nombreMedico(m)} · {m.especialidad}{m.activo ? '' : ' (inactivo)'}
        </option>
      ))}
    </select>
  )
}
