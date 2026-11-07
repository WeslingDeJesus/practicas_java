import { useState } from 'react'
import { configuracionService, feriadoService, leerError } from '../api/servicio'
import { Alerta, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import { DIAS_SEMANA, formatoFechaLarga } from '../utils/formato'
import { horaInput, limpiarNulos, NIVEL, useDatos, useFormulario, useSesion } from '../utils/hooks'

const NUMERICOS = ['diasLaborablesMes', 'horasJornadaDiaria', 'recargoDiurno', 'recargoNocturno', 'recargoDescanso',
  'recargoFeriado', 'maxHorasDiarias', 'maxHorasSemanales', 'maxHorasMensuales', 'diasRetroactivos']

function Reglas({ config, editable, notificar, onGuardado }) {
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { ...limpiarNulos(config), inicioNocturno: horaInput(config.inicioNocturno), finNocturno: horaInput(config.finNocturno) },
    (f) => configuracionService.actualizar({
      ...f, ...Object.fromEntries(NUMERICOS.map((k) => [k, f[k] === '' ? null : Number(f[k])])),
    }),
    (g) => { notificar('Configuración guardada'); onGuardado(g) },
  )
  const num = (name, props = {}) => <input type="number" name={name} value={form[name]} onChange={cambiar} disabled={!editable} step="0.01" {...props} />
  const interruptor = (name, titulo, detalle) => (
    <label className="interruptor">
      <input type="checkbox" name={name} checked={form[name]} onChange={cambiar} disabled={!editable} />
      <span className="interruptor-pista" aria-hidden="true" />
      <span><strong>{titulo}</strong><small className="texto-suave">{detalle}</small></span>
    </label>
  )

  // Ejemplo con un salario de 30,000 para que se entienda el efecto de cada regla
  const tarifa = 30000 / Number(form.diasLaborablesMes || 1) / Number(form.horasJornadaDiaria || 1)

  return (
    <form className="form tarjeta panel" onSubmit={enviar} noValidate>
      {!editable && <p className="aviso-limite"><Icon name="lock" size={15} /> Solo el administrador puede modificar las reglas.</p>}
      <Alerta>{mensaje}</Alerta>

      <p className="form-seccion">Empresa</p>
      <div className="fila">
        <Campo label="Nombre de la empresa *" error={errores.nombreEmpresa}><input name="nombreEmpresa" value={form.nombreEmpresa} onChange={cambiar} disabled={!editable} maxLength={120} /></Campo>
        <Campo label="RNC" error={errores.rnc}><input name="rnc" value={form.rnc} onChange={cambiar} disabled={!editable} maxLength={20} /></Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Dirección" error={errores.direccion}><input name="direccion" value={form.direccion} onChange={cambiar} disabled={!editable} maxLength={200} /></Campo>
        <Campo label="Teléfono" error={errores.telefono}><input name="telefono" value={form.telefono} onChange={cambiar} disabled={!editable} maxLength={20} /></Campo>
        <Campo label="Moneda *" error={errores.moneda}><input name="moneda" value={form.moneda} onChange={cambiar} disabled={!editable} maxLength={5} /></Campo>
      </div>

      <p className="form-seccion">Tarifa por hora <small className="texto-suave">salario mensual ÷ días ÷ horas</small></p>
      <div className="fila">
        <Campo label="Días laborables por mes" error={errores.diasLaborablesMes}>{num('diasLaborablesMes')}</Campo>
        <Campo label="Horas de la jornada diaria" error={errores.horasJornadaDiaria}>{num('horasJornadaDiaria')}</Campo>
      </div>
      <p className="texto-suave texto-chico nota-form">Ejemplo: con un salario de 30,000 la hora normal vale {tarifa.toFixed(2)}.</p>

      <p className="form-seccion">Recargos (%)</p>
      <div className="fila fila-4">
        <Campo label="Diurno" error={errores.recargoDiurno}>{num('recargoDiurno')}</Campo>
        <Campo label="Nocturno" error={errores.recargoNocturno}>{num('recargoNocturno')}</Campo>
        <Campo label="Día de descanso" error={errores.recargoDescanso}>{num('recargoDescanso')}</Campo>
        <Campo label="Feriado" error={errores.recargoFeriado}>{num('recargoFeriado')}</Campo>
      </div>
      <p className="texto-suave texto-chico nota-form">
        Una hora diurna se paga a {(tarifa * (1 + Number(form.recargoDiurno || 0) / 100)).toFixed(2)}; una nocturna a {(tarifa * (1 + Number(form.recargoNocturno || 0) / 100)).toFixed(2)}.
      </p>
      <div className="fila fila-3">
        <Campo label="Inicio del horario nocturno" error={errores.inicioNocturno}><input type="time" name="inicioNocturno" value={form.inicioNocturno} onChange={cambiar} disabled={!editable} /></Campo>
        <Campo label="Fin del horario nocturno" error={errores.finNocturno}><input type="time" name="finNocturno" value={form.finNocturno} onChange={cambiar} disabled={!editable} /></Campo>
        <Campo label="Día de descanso semanal" error={errores.diaDescanso}>
          <select name="diaDescanso" value={form.diaDescanso} onChange={cambiar} disabled={!editable}>
            {Object.entries(DIAS_SEMANA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Campo>
      </div>

      <p className="form-seccion">Límites y controles</p>
      <div className="fila fila-4">
        <Campo label="Máx. horas por día" error={errores.maxHorasDiarias}>{num('maxHorasDiarias')}</Campo>
        <Campo label="Máx. horas por semana" error={errores.maxHorasSemanales}>{num('maxHorasSemanales')}</Campo>
        <Campo label="Máx. horas por mes" error={errores.maxHorasMensuales}>{num('maxHorasMensuales')}</Campo>
        <Campo label="Días retroactivos" error={errores.diasRetroactivos}>{num('diasRetroactivos', { step: 1 })}</Campo>
      </div>
      {interruptor('bloquearExceso', 'Bloquear registros que superen un límite', 'Si está apagado, se aceptan con un aviso visible para quien aprueba')}
      {interruptor('requiereValidacionRrhh', 'Aprobación en dos niveles', 'Supervisor y luego RRHH. Si está apagado, basta con el supervisor')}

      {editable && (
        <footer className="form-acciones">
          <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar configuración'}</button>
        </footer>
      )}
    </form>
  )
}

function Feriados({ notificar }) {
  const [anio, setAnio] = useState(new Date().getFullYear())
  const { datos: feriados, error, recargar } = useDatos(() => feriadoService.listar({ anio }), [anio])
  const [nuevo, setNuevo] = useState({ fecha: '', descripcion: '' })
  const [mensaje, setMensaje] = useState('')

  const agregar = async (e) => {
    e.preventDefault()
    setMensaje('')
    try {
      await feriadoService.crear(nuevo)
      setNuevo({ fecha: '', descripcion: '' })
      notificar('Feriado agregado')
      recargar()
    } catch (err) {
      const { mensaje: m, errores } = leerError(err)
      setMensaje(Object.values(errores)[0] ?? m)
    }
  }
  const quitar = async (f) => {
    try {
      await feriadoService.eliminar(f.id)
      notificar('Feriado eliminado')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  return (
    <div className="tarjeta panel">
      <div className="panel-titulo">
        <div>
          <h3>Feriados {anio}</h3>
          <p className="texto-suave">Las horas en estas fechas llevan el recargo de feriado. Verifica los traslados del calendario oficial.</p>
        </div>
        <div className="navegador-fecha">
          <button className="btn-icono" onClick={() => setAnio(anio - 1)} aria-label="Año anterior"><Icon name="chevronLeft" /></button>
          <strong className="tabular anio">{anio}</strong>
          <button className="btn-icono" onClick={() => setAnio(anio + 1)} aria-label="Año siguiente"><Icon name="chevronRight" /></button>
        </div>
      </div>

      <form className="fila-feriado" onSubmit={agregar}>
        <input type="date" value={nuevo.fecha} onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })} aria-label="Fecha" required />
        <input placeholder="Descripción" value={nuevo.descripcion} onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} maxLength={100} aria-label="Descripción" required />
        <button className="btn btn-primario btn-chico" type="submit"><Icon name="plus" size={15} /> Agregar</button>
      </form>
      <Alerta>{mensaje}</Alerta>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!feriados && !error && <Cargando />}
      {feriados?.length === 0 && <Vacio icono="calendar">No hay feriados registrados para {anio}.</Vacio>}
      {feriados?.length > 0 && (
        <ul className="lista-feriados">
          {feriados.map((f) => (
            <li key={f.id}>
              <span className="celda-doble"><strong>{f.descripcion}</strong><span className="texto-suave primera-mayuscula">{formatoFechaLarga(f.fecha)}</span></span>
              <button className="btn-icono peligro" onClick={() => quitar(f)} title="Eliminar" aria-label={`Eliminar ${f.descripcion}`}><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function ConfiguracionPage({ notificar }) {
  const { puede, actualizarConfig } = useSesion()
  const [pestana, setPestana] = useState('reglas')
  const { datos: config, error, recargar } = useDatos(() => configuracionService.obtener(), [])

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Configuración</h1>
          <p className="texto-suave">Reglas de cálculo, límites, flujo de aprobación y calendario de feriados</p>
        </div>
      </header>
      <div className="segmentado" role="tablist">
        <button role="tab" aria-selected={pestana === 'reglas'} className={pestana === 'reglas' ? 'activo' : ''} onClick={() => setPestana('reglas')}>Reglas de cálculo</button>
        <button role="tab" aria-selected={pestana === 'feriados'} className={pestana === 'feriados' ? 'activo' : ''} onClick={() => setPestana('feriados')}>Feriados</button>
      </div>
      {pestana === 'reglas' && (
        error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
          : !config ? <Cargando />
            : <Reglas key={JSON.stringify(config)} config={config} editable={puede(NIVEL.ADMIN)} notificar={notificar}
              onGuardado={(c) => { actualizarConfig(c); recargar() }} />
      )}
      {pestana === 'feriados' && <Feriados notificar={notificar} />}
    </>
  )
}
