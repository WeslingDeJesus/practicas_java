import { useState } from 'react'
import { leerError, periodoService } from '../api/servicio'
import { Alerta, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { dinero, formatoFecha, formatoFechaHora, horas, nombreMes, rangoMes } from '../utils/formato'
import { abrirReporteImpreso, NIVEL, useDatos, useFormulario, useSesion } from '../utils/hooks'

function PeriodoForm({ periodo, onGuardado, onCancelar }) {
  const editando = Boolean(periodo?.id)
  const sugerido = rangoMes(0)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      nombre: periodo?.nombre ?? `Nómina ${nombreMes(sugerido.desde.slice(0, 7), true)}`,
      fechaInicio: periodo?.fechaInicio ?? sugerido.desde,
      fechaFin: periodo?.fechaFin ?? sugerido.hasta,
      observaciones: periodo?.observaciones ?? '',
    },
    (f) => (editando ? periodoService.actualizar(periodo.id, f) : periodoService.crear(f)),
    (g) => onGuardado(g, editando),
  )
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <Campo label="Nombre *" error={errores.nombre}><input name="nombre" value={form.nombre} onChange={cambiar} maxLength={80} autoFocus /></Campo>
      <div className="fila">
        <Campo label="Desde *" error={errores.fechaInicio}><input type="date" name="fechaInicio" value={form.fechaInicio} onChange={cambiar} /></Campo>
        <Campo label="Hasta *" error={errores.fechaFin}><input type="date" name="fechaFin" value={form.fechaFin} onChange={cambiar} /></Campo>
      </div>
      <Campo label="Observaciones" error={errores.observaciones}><textarea name="observaciones" rows={2} value={form.observaciones} onChange={cambiar} maxLength={300} /></Campo>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar' : 'Crear período'}</button>
      </footer>
    </form>
  )
}

function DetallePeriodo({ id, notificar, onCambio }) {
  const { config, puede } = useSesion()
  const { datos: r, error, recargar } = useDatos(() => periodoService.resumen(id), [id])
  const [confirmar, setConfirmar] = useState(null) // 'cerrar' | 'reabrir' | 'eliminar'
  const [motivo, setMotivo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  const m = config?.moneda ?? 'RD$'

  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!r) return <Cargando />
  const p = r.periodo
  const cerrado = p.estado === 'CERRADO'

  const ejecutar = async () => {
    setEnviando(true)
    setMensaje('')
    try {
      if (confirmar === 'cerrar') await periodoService.cerrar(id)
      if (confirmar === 'reabrir') await periodoService.reabrir(id, motivo)
      if (confirmar === 'eliminar') await periodoService.eliminar(id)
      notificar({ cerrar: 'Período cerrado: las horas quedaron como pagadas', reabrir: 'Período reabierto', eliminar: 'Período eliminado' }[confirmar])
      setConfirmar(null)
      onCambio(confirmar === 'eliminar')
      if (confirmar !== 'eliminar') recargar()
    } catch (err) {
      setMensaje(leerError(err).mensaje)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="tarjeta panel">
      <div className="panel-titulo">
        <div>
          <h3>{p.nombre}</h3>
          <p className="texto-suave">{formatoFecha(p.fechaInicio)} al {formatoFecha(p.fechaFin)}
            {cerrado && ` · cerrado ${formatoFechaHora(p.fechaCierre)} por ${p.cerradoPor}`}</p>
        </div>
        <span className={`badge ${cerrado ? 'estado-pagada' : 'estado-pendiente'}`}>{cerrado ? 'Cerrado' : 'Abierto'}</span>
      </div>

      {!cerrado && r.pendientes > 0 && (
        <p className="aviso-limite"><Icon name="alert" size={15} /> Hay {r.pendientes} {r.pendientes === 1 ? 'solicitud' : 'solicitudes'} por aprobar en este rango. Resuélvelas antes de cerrar.</p>
      )}
      <dl className="hr-totales en-pantalla">
        <div><dt>{cerrado ? 'Pagadas' : 'Aprobadas a pagar'}</dt><dd>{r.totales.registros}</dd></div>
        <div><dt>Horas</dt><dd>{horas(r.totales.horasTotales)}</dd></div>
        <div><dt>Empleados</dt><dd>{r.porEmpleado.length}</dd></div>
        <div className="hr-total-monto"><dt>Monto</dt><dd>{dinero(r.totales.monto, m)}</dd></div>
      </dl>

      {r.porEmpleado.length === 0 ? <Vacio icono="wallet">No hay horas aprobadas en este período.</Vacio> : (
        <table className="tabla tabla-compacta">
          <thead><tr><th>Empleado</th><th className="derecha">Reg.</th><th className="derecha">Horas</th><th className="derecha">Monto</th></tr></thead>
          <tbody>
            {r.porEmpleado.map((g) => (
              <tr key={g.clave}>
                <td><span className="celda-doble">{g.etiqueta}<span className="texto-suave">{g.detalle}</span></span></td>
                <td className="tabular derecha">{g.registros}</td>
                <td className="tabular derecha">{horas(g.horasTotales)}</td>
                <td className="tabular derecha"><strong>{dinero(g.monto, m)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="form-acciones">
        <button className="btn btn-secundario" onClick={() => abrirReporteImpreso({ periodoId: id, estado: 'PAGABLES', agrupar: 'EMPLEADO', detalle: true })}>
          <Icon name="printer" size={16} /> Imprimir nómina
        </button>
        {!cerrado && <button className="btn btn-secundario" onClick={() => setConfirmar('eliminar')}><Icon name="trash" size={16} /> Eliminar</button>}
        {cerrado && puede(NIVEL.ADMIN) && <button className="btn btn-secundario" onClick={() => setConfirmar('reabrir')}><Icon name="refresh" size={16} /> Reabrir</button>}
        {!cerrado && (
          <button className="btn btn-primario" onClick={() => setConfirmar('cerrar')} disabled={r.pendientes > 0}>
            <Icon name="lock" size={16} /> Cerrar y marcar como pagadas
          </button>
        )}
      </footer>

      {confirmar && (
        <Modal titulo={{ cerrar: 'Cerrar período', reabrir: 'Reabrir período', eliminar: 'Eliminar período' }[confirmar]} onClose={() => setConfirmar(null)}>
          <Alerta>{mensaje}</Alerta>
          {confirmar === 'cerrar' && (
            <p className="confirmar">Se marcarán como <strong>pagadas</strong> {r.totales.registros} solicitudes por <strong>{dinero(r.totales.monto, m)}</strong>, y ya no se podrán registrar ni modificar horas entre el {formatoFecha(p.fechaInicio)} y el {formatoFecha(p.fechaFin)}.</p>
          )}
          {confirmar === 'eliminar' && <p className="confirmar">¿Eliminar <strong>{p.nombre}</strong>? Las horas no se modifican.</p>}
          {confirmar === 'reabrir' && (
            <div className="form">
              <p className="confirmar">Las horas pagadas volverán a <strong>aprobadas</strong> para poder corregir la nómina.</p>
              <label className="campo"><span>Motivo *</span><textarea rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} autoFocus /></label>
            </div>
          )}
          <footer className="form-acciones">
            <button className="btn btn-secundario" onClick={() => setConfirmar(null)}>Cancelar</button>
            <button className={`btn ${confirmar === 'cerrar' ? 'btn-primario' : 'btn-peligro'}`} onClick={ejecutar} disabled={enviando}>
              {enviando ? 'Procesando…' : 'Confirmar'}
            </button>
          </footer>
        </Modal>
      )}
    </div>
  )
}

export default function NominaPage({ notificar }) {
  const { config } = useSesion()
  const { datos: periodos, error, recargar } = useDatos(() => periodoService.listar(), [])
  const [elegido, setElegido] = useState(null)
  const [creando, setCreando] = useState(false)
  const seleccionado = elegido ?? periodos?.find((p) => p.estado === 'ABIERTO')?.id ?? periodos?.[0]?.id

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Nómina de horas extra</h1>
          <p className="texto-suave">Al cerrar un período, las horas aprobadas pasan a pagadas y sus fechas quedan bloqueadas</p>
        </div>
        <button className="btn btn-primario" onClick={() => setCreando(true)}><Icon name="plus" size={17} /> Nuevo período</button>
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!periodos && !error && <Cargando />}
      {periodos?.length === 0 && <Vacio icono="wallet">Crea el primer período de nómina.</Vacio>}

      {periodos?.length > 0 && (
        <div className="nomina">
          <ul className="tarjeta lista-periodos">
            {periodos.map((p) => (
              <li key={p.id}>
                <button className={p.id === seleccionado ? 'activo' : ''} onClick={() => setElegido(p.id)}>
                  <span className="celda-doble">
                    <strong>{p.nombre}</strong>
                    <span className="texto-suave">{formatoFecha(p.fechaInicio)} – {formatoFecha(p.fechaFin)}</span>
                  </span>
                  <span className="celda-doble derecha">
                    <span className={`badge ${p.estado === 'CERRADO' ? 'estado-pagada' : 'estado-pendiente'}`}>{p.estado === 'CERRADO' ? 'Cerrado' : 'Abierto'}</span>
                    {p.totalMonto != null && <span className="texto-suave tabular">{dinero(p.totalMonto, config?.moneda)}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {seleccionado && (
            <DetallePeriodo key={seleccionado} id={seleccionado} notificar={notificar}
              onCambio={(eliminado) => { if (eliminado) setElegido(null); recargar() }} />
          )}
        </div>
      )}

      {creando && (
        <Modal titulo="Nuevo período de nómina" onClose={() => setCreando(false)}>
          <PeriodoForm onCancelar={() => setCreando(false)}
            onGuardado={(p) => { setCreando(false); setElegido(p.id); notificar('Período creado'); recargar() }} />
        </Modal>
      )}
    </>
  )
}
