import { useEffect, useState } from 'react'
import { empleadoService, horaExtraService, leerError } from '../api/servicio'
import { dinero, fechaISO, horas } from '../utils/formato'
import { horaInput, NIVEL, useFormulario, useRetardo, useSesion } from '../utils/hooks'
import { Alerta, Campo } from './Campo'
import Icon from './Icon'
import { TipoDiaChip } from './Insignias'

/**
 * Registro o corrección de horas extra. Mientras se escribe, el backend calcula horas
 * diurnas/nocturnas, tipo de día, monto y avisos de límite (vista previa sin guardar).
 */
export default function HoraExtraForm({ registro, onGuardado, onCancelar }) {
  const { usuario, config, puede } = useSesion()
  const editando = Boolean(registro?.id)
  const eligeEmpleado = !editando && puede(NIVEL.SUPERVISOR)
  const [empleados, setEmpleados] = useState(null)
  const [previa, setPrevia] = useState(null) // { datos } | { error }

  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      empleadoId: registro?.empleado?.id ?? usuario.empleadoId ?? '',
      fecha: registro?.fecha ?? fechaISO(),
      horaInicio: horaInput(registro?.horaInicio) || '17:00',
      horaFin: horaInput(registro?.horaFin) || '19:00',
      motivo: registro?.motivo ?? '',
    },
    (f) => {
      const cuerpo = { ...f, empleadoId: f.empleadoId === '' ? null : Number(f.empleadoId) }
      return editando ? horaExtraService.actualizar(registro.id, cuerpo) : horaExtraService.crear(cuerpo)
    },
    (guardado) => onGuardado(guardado, editando),
  )

  useEffect(() => {
    if (eligeEmpleado) empleadoService.listar({ activos: true }).then(setEmpleados).catch(() => setEmpleados([]))
  }, [eligeEmpleado])

  // Vista previa del cálculo (con retardo para no llamar al API en cada tecla)
  const datosCalculo = useRetardo(JSON.stringify([form.empleadoId, form.fecha, form.horaInicio, form.horaFin]), 350)
  useEffect(() => {
    const [empleadoId, fecha, horaInicio, horaFin] = JSON.parse(datosCalculo)
    if (!fecha || !horaInicio || !horaFin || (eligeEmpleado && !empleadoId && !usuario.empleadoId)) {
      return
    }
    let vigente = true
    horaExtraService
      .calcular({ empleadoId: empleadoId === '' ? null : Number(empleadoId), fecha, horaInicio, horaFin, motivo: '-' }, registro?.id)
      .then((d) => vigente && setPrevia({ datos: d }))
      .catch((err) => vigente && setPrevia({ error: leerError(err).mensaje }))
    return () => { vigente = false }
  }, [datosCalculo, eligeEmpleado, usuario.empleadoId, registro?.id])

  const moneda = config?.moneda ?? 'RD$'
  const p = previa?.datos
  const sinEmpleado = eligeEmpleado && !form.empleadoId

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>

      {eligeEmpleado ? (
        <Campo label="Empleado *" error={errores.empleadoId}>
          <select name="empleadoId" value={form.empleadoId} onChange={cambiar} autoFocus>
            <option value="">{empleados ? 'Selecciona…' : 'Cargando…'}</option>
            {empleados?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombreCompleto} · {e.departamento.nombre}{e.id === usuario.empleadoId ? ' (tú)' : ''}
              </option>
            ))}
          </select>
        </Campo>
      ) : (
        <p className="texto-suave">
          Empleado: <strong className="texto">{registro?.empleado?.nombreCompleto ?? usuario.empleadoNombre}</strong>
        </p>
      )}

      <div className="fila fila-3">
        <Campo label="Fecha *" error={errores.fecha}>
          <input type="date" name="fecha" value={form.fecha} onChange={cambiar} max={fechaISO()} />
        </Campo>
        <Campo label="Hora de inicio *" error={errores.horaInicio}>
          <input type="time" name="horaInicio" value={form.horaInicio} onChange={cambiar} step={900} />
        </Campo>
        <Campo label="Hora de fin *" error={errores.horaFin}>
          <input type="time" name="horaFin" value={form.horaFin} onChange={cambiar} step={900} />
        </Campo>
      </div>
      <p className="texto-suave texto-chico nota-form">
        Si la hora de fin es menor que la de inicio, se entiende que terminó al día siguiente.
      </p>

      <Campo label="Motivo / tarea realizada *" error={errores.motivo}>
        <textarea name="motivo" value={form.motivo} onChange={cambiar} rows={2} maxLength={300}
          placeholder="Ej.: Cierre contable mensual, mantenimiento de la línea 2…" />
      </Campo>

      <div className="calculo" aria-live="polite">
        <p className="form-seccion">Cálculo</p>
        {sinEmpleado ? <p className="texto-suave">Selecciona el empleado para calcular.</p>
          : previa?.error ? <p className="aviso-limite peligro"><Icon name="ban" size={15} /> {previa.error}</p>
            : !p ? <p className="texto-suave">Calculando…</p>
              : (
                <>
                  <div className="calculo-datos">
                    <div><span>Tipo de día</span><TipoDiaChip tipo={p.tipoDia} /></div>
                    <div><span>Diurnas</span><strong className="tabular">{horas(p.horasDiurnas)}</strong></div>
                    <div><span>Nocturnas</span><strong className="tabular">{horas(p.horasNocturnas)}</strong></div>
                    <div><span>Total</span><strong className="tabular">{horas(p.horasTotales)}</strong></div>
                    <div><span>Tarifa/hora</span><strong className="tabular">{dinero(p.tarifaHora, moneda)}</strong></div>
                    <div className="calculo-monto"><span>Monto estimado</span><strong className="tabular">{dinero(p.monto, moneda)}</strong></div>
                  </div>
                  <p className="texto-suave texto-chico">{p.descripcionDia}</p>
                  {p.avisos.map((a) => (
                    <p key={a} className={`aviso-limite ${p.bloqueado ? 'peligro' : ''}`}><Icon name="alert" size={15} /> {a}</p>
                  ))}
                </>
              )}
      </div>

      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando || p?.bloqueado}>
          <Icon name="send" size={16} /> {guardando ? 'Enviando…' : editando ? 'Corregir y reenviar' : 'Enviar para aprobación'}
        </button>
      </footer>
    </form>
  )
}
