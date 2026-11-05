import { useState } from 'react'
import { recetaService } from '../api/clinicaService'
import { folio, nombreCompleto } from '../utils/formato'
import { abrirRecetaImpresa, numeroONulo, useFormulario } from '../utils/hooks'
import { Alerta, Campo } from './Campo'
import Icon from './Icon'
import { SelectMedico, SelectPaciente } from './Selectores'

const LINEA = { medicamento: '', dosis: '', frecuencia: '', duracion: '', cantidad: '', indicaciones: '' }

/**
 * Emitir una receta. Puede venir de una consulta (`consulta`) o de un paciente (`paciente`).
 * Al guardar muestra la confirmación con el botón de imprimir.
 */
export default function RecetaForm({ paciente, consulta, onGuardado, onCancelar }) {
  const pacienteFijo = consulta?.paciente ?? paciente
  const [emitida, setEmitida] = useState(null)

  const { form, setForm, cambiar, errores, setErrores, mensaje, guardando, enviar } = useFormulario(
    {
      pacienteId: pacienteFijo?.id ?? '',
      medicoId: consulta?.medico.id ?? '',
      diagnostico: consulta?.diagnostico ?? '',
      indicaciones: '',
      medicamentos: [{ ...LINEA }],
    },
    (f) => recetaService.crear({
      ...f,
      pacienteId: numeroONulo(f.pacienteId),
      medicoId: numeroONulo(f.medicoId),
      consultaId: consulta?.id ?? null,
    }),
    (receta) => { setEmitida(receta); onGuardado(receta) },
  )

  const cambiarLinea = (i, campo, valor) => {
    setForm((f) => ({ ...f, medicamentos: f.medicamentos.map((m, j) => (j === i ? { ...m, [campo]: valor } : m)) }))
    setErrores((er) => ({ ...er, [`medicamentos[${i}].${campo}`]: undefined, medicamentos: undefined }))
  }
  const agregarLinea = () => setForm((f) => ({ ...f, medicamentos: [...f.medicamentos, { ...LINEA }] }))
  const quitarLinea = (i) => {
    setForm((f) => ({ ...f, medicamentos: f.medicamentos.filter((_, j) => j !== i) }))
    setErrores({}) // los índices de los errores dejan de corresponder
  }

  if (emitida) {
    return (
      <div className="exito">
        <span className="estado-icono"><Icon name="checkCircle" size={28} /></span>
        <h3>Receta #{folio(emitida.id)} emitida</h3>
        <p className="texto-suave">
          Para {nombreCompleto(emitida.paciente)} · {emitida.medicamentos.length}{' '}
          {emitida.medicamentos.length === 1 ? 'medicamento' : 'medicamentos'}
        </p>
        <footer className="form-acciones centrado">
          <button className="btn btn-secundario" onClick={onCancelar}>Cerrar</button>
          <button className="btn btn-primario" onClick={() => abrirRecetaImpresa(emitida.id)} autoFocus>
            <Icon name="printer" size={17} /> Imprimir receta
          </button>
        </footer>
      </div>
    )
  }

  const errorLinea = (i, campo) => errores[`medicamentos[${i}].${campo}`]

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Paciente *" error={errores.pacienteId}>
          {pacienteFijo
            ? <input value={nombreCompleto(pacienteFijo)} disabled />
            : <SelectPaciente value={form.pacienteId} onChange={cambiar} autoFocus />}
        </Campo>
        <Campo label="Médico que prescribe *" error={errores.medicoId}>
          <SelectMedico value={form.medicoId} onChange={cambiar} />
        </Campo>
      </div>
      {pacienteFijo?.alergias && (
        <p className="aviso-alergia"><strong>Alergias:</strong> {pacienteFijo.alergias}</p>
      )}
      <Campo label="Diagnóstico" error={errores.diagnostico}>
        <input name="diagnostico" value={form.diagnostico} onChange={cambiar} maxLength={300} />
      </Campo>

      <div className="form-seccion con-accion">
        <span>Medicamentos</span>
        {errores.medicamentos && <small className="texto-peligro">{errores.medicamentos}</small>}
      </div>
      <ol className="lineas-receta">
        {form.medicamentos.map((m, i) => (
          <li key={i} className="linea-receta">
            <span className="linea-numero">{i + 1}</span>
            <div className="linea-campos">
              <div className="fila fila-receta">
                <Campo label="Medicamento *" error={errorLinea(i, 'medicamento')}>
                  <input value={m.medicamento} onChange={(e) => cambiarLinea(i, 'medicamento', e.target.value)} maxLength={120} placeholder="Amoxicilina" />
                </Campo>
                <Campo label="Dosis *" error={errorLinea(i, 'dosis')}>
                  <input value={m.dosis} onChange={(e) => cambiarLinea(i, 'dosis', e.target.value)} maxLength={60} placeholder="500 mg" />
                </Campo>
                <Campo label="Frecuencia *" error={errorLinea(i, 'frecuencia')}>
                  <input value={m.frecuencia} onChange={(e) => cambiarLinea(i, 'frecuencia', e.target.value)} maxLength={60} placeholder="Cada 8 horas" />
                </Campo>
              </div>
              <div className="fila fila-receta">
                <Campo label="Duración" error={errorLinea(i, 'duracion')}>
                  <input value={m.duracion} onChange={(e) => cambiarLinea(i, 'duracion', e.target.value)} maxLength={60} placeholder="7 días" />
                </Campo>
                <Campo label="Cantidad" error={errorLinea(i, 'cantidad')}>
                  <input value={m.cantidad} onChange={(e) => cambiarLinea(i, 'cantidad', e.target.value)} maxLength={40} placeholder="21 cápsulas" />
                </Campo>
                <Campo label="Indicaciones" error={errorLinea(i, 'indicaciones')}>
                  <input value={m.indicaciones} onChange={(e) => cambiarLinea(i, 'indicaciones', e.target.value)} maxLength={200} placeholder="Después de comer" />
                </Campo>
              </div>
            </div>
            {form.medicamentos.length > 1 && (
              <button type="button" className="btn-icono peligro" onClick={() => quitarLinea(i)} aria-label={`Quitar medicamento ${i + 1}`}>
                <Icon name="trash" size={16} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {form.medicamentos.length < 15 && (
        <button type="button" className="btn btn-secundario btn-agregar" onClick={agregarLinea}>
          <Icon name="plus" size={16} /> Agregar medicamento
        </button>
      )}

      <Campo label="Indicaciones generales" error={errores.indicaciones}>
        <textarea name="indicaciones" rows={2} maxLength={1000} value={form.indicaciones} onChange={cambiar} placeholder="Reposo, dieta, próxima cita…" />
      </Campo>

      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>
          {guardando ? 'Emitiendo…' : 'Emitir receta'}
        </button>
      </footer>
    </form>
  )
}
