import { useState } from 'react'
import { departamentoService, empleadoService, leerErrorAsync, periodoService, reporteService } from '../api/servicio'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import { StatCard } from '../components/Graficos'
import Icon from '../components/Icon'
import { EstadoBadge, TipoDiaChip } from '../components/Insignias'
import { dinero, ESTADOS, fechaISO, formatoFecha, horario, horas, rangoMes, TIPOS_DIA } from '../utils/formato'
import { abrirReporteImpreso, NIVEL, useDatos, useSesion } from '../utils/hooks'

const AGRUPACIONES = [
  { clave: 'EMPLEADO', etiqueta: 'Empleado' },
  { clave: 'DEPARTAMENTO', etiqueta: 'Departamento' },
  { clave: 'MES', etiqueta: 'Mes' },
  { clave: 'TIPO', etiqueta: 'Tipo de día' },
  { clave: 'ESTADO', etiqueta: 'Estado' },
]

const PRESETS = [
  { etiqueta: 'Este mes', rango: () => ({ desde: rangoMes(0).desde, hasta: fechaISO() }) },
  { etiqueta: 'Mes anterior', rango: () => rangoMes(-1) },
  { etiqueta: 'Últimos 3 meses', rango: () => ({ desde: rangoMes(-2).desde, hasta: fechaISO() }) },
  { etiqueta: 'Este año', rango: () => ({ desde: `${new Date().getFullYear()}-01-01`, hasta: fechaISO() }) },
]

export default function ReportesPage({ notificar }) {
  const { config, puede } = useSesion()
  const moneda = config?.moneda ?? 'RD$'
  const [f, setF] = useState({
    ...rangoMes(0), hasta: fechaISO(), periodoId: '', departamentoId: '', empleadoId: '',
    estado: 'VIGENTES', tipoDia: '', agrupar: 'EMPLEADO', detalle: false,
  })
  const [descargando, setDescargando] = useState('')

  const { datos: r, error, cargando, recargar } = useDatos(() => reporteService.horas(f), [f])
  const { datos: departamentos } = useDatos(() => departamentoService.listar(), [])
  const { datos: empleados } = useDatos(() => (puede(NIVEL.SUPERVISOR) ? empleadoService.listar() : Promise.resolve([])), [])
  const { datos: periodos } = useDatos(() => (puede(NIVEL.RRHH) ? periodoService.listar() : Promise.resolve([])), [])

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target
    setF((x) => ({ ...x, [name]: type === 'checkbox' ? checked : value }))
  }

  const descargar = async (contenido) => {
    setDescargando(contenido)
    try {
      await reporteService.descargarCsv(f, contenido)
    } catch (err) {
      notificar((await leerErrorAsync(err)).mensaje, 'error')
    } finally {
      setDescargando('')
    }
  }

  const maxMonto = Math.max(1, ...(r?.grupos ?? []).map((g) => Number(g.monto)))
  const etiquetaGrupo = AGRUPACIONES.find((a) => a.clave === f.agrupar)?.etiqueta

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Reportes</h1>
          <p className="texto-suave">Horas y costos por período, agrupados como necesites{!puede(NIVEL.RRHH) && ' (solo lo que te corresponde ver)'}</p>
        </div>
        <div className="cabecera-acciones">
          <button className="btn btn-secundario" onClick={() => descargar('resumen')} disabled={!!descargando}>
            <Icon name="download" size={16} /> {descargando === 'resumen' ? 'Descargando…' : 'CSV resumen'}
          </button>
          <button className="btn btn-secundario" onClick={() => descargar('detalle')} disabled={!!descargando}>
            <Icon name="download" size={16} /> {descargando === 'detalle' ? 'Descargando…' : 'CSV detalle'}
          </button>
          <button className="btn btn-primario" onClick={() => abrirReporteImpreso({ ...f, detalle: f.detalle })}>
            <Icon name="printer" size={16} /> Imprimir / PDF
          </button>
        </div>
      </header>

      <div className="tarjeta panel filtros-reporte">
        <div className="presets">
          {PRESETS.map((p) => (
            <button key={p.etiqueta} className="chip chip-accion" onClick={() => setF((x) => ({ ...x, ...p.rango(), periodoId: '' }))}>{p.etiqueta}</button>
          ))}
        </div>
        <div className="filtros-rejilla">
          <label className="campo"><span>Desde</span><input type="date" name="desde" value={f.desde} onChange={cambiar} disabled={!!f.periodoId} /></label>
          <label className="campo"><span>Hasta</span><input type="date" name="hasta" value={f.hasta} onChange={cambiar} disabled={!!f.periodoId} /></label>
          {puede(NIVEL.RRHH) && (
            <label className="campo"><span>Período de nómina</span>
              <select name="periodoId" value={f.periodoId} onChange={cambiar}>
                <option value="">— Usar fechas —</option>
                {periodos?.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.estado === 'CERRADO' ? ' (cerrado)' : ''}</option>)}
              </select>
            </label>
          )}
          {puede(NIVEL.SUPERVISOR) && (
            <label className="campo"><span>Departamento</span>
              <select name="departamentoId" value={f.departamentoId} onChange={cambiar}>
                <option value="">Todos</option>
                {departamentos?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </select>
            </label>
          )}
          {puede(NIVEL.SUPERVISOR) && (
            <label className="campo"><span>Empleado</span>
              <select name="empleadoId" value={f.empleadoId} onChange={cambiar}>
                <option value="">Todos</option>
                {empleados?.map((e) => <option key={e.id} value={e.id}>{e.nombreCompleto}</option>)}
              </select>
            </label>
          )}
          <label className="campo"><span>Estado</span>
            <select name="estado" value={f.estado} onChange={cambiar}>
              <option value="VIGENTES">Todas salvo rechazadas/anuladas</option>
              <option value="PAGABLES">Aprobadas y pagadas</option>
              {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>Solo {v.etiqueta.toLowerCase()}</option>)}
            </select>
          </label>
          <label className="campo"><span>Tipo de día</span>
            <select name="tipoDia" value={f.tipoDia} onChange={cambiar}>
              <option value="">Todos</option>
              {Object.entries(TIPOS_DIA).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
            </select>
          </label>
        </div>
        <div className="filtros-pie">
          <div className="segmentado sin-margen" role="tablist" aria-label="Agrupar por">
            {AGRUPACIONES.map((a) => (
              <button key={a.clave} role="tab" aria-selected={f.agrupar === a.clave} className={f.agrupar === a.clave ? 'activo' : ''}
                onClick={() => setF((x) => ({ ...x, agrupar: a.clave }))}>{a.etiqueta}</button>
            ))}
          </div>
          <label className="interruptor">
            <input type="checkbox" name="detalle" checked={f.detalle} onChange={cambiar} />
            <span className="interruptor-pista" aria-hidden="true" />
            <span><strong>Incluir detalle</strong><small className="texto-suave">Cada registro individual</small></span>
          </label>
        </div>
      </div>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!r && !error && cargando && <Cargando />}

      {r && (
        <>
          <p className="texto-suave resumen-filtros">{formatoFecha(r.desde)} al {formatoFecha(r.hasta)} · {r.filtros}</p>
          <section className="stats">
            <StatCard icono="file" etiqueta="Registros" valor={r.totales.registros} />
            <StatCard icono="clock" etiqueta="Horas totales" valor={horas(r.totales.horasTotales)} nota={`${horas(r.totales.horasDiurnas)} diurnas`} />
            <StatCard icono="moon" etiqueta="Horas nocturnas" valor={horas(r.totales.horasNocturnas)} />
            <StatCard icono="wallet" etiqueta="Monto total" valor={dinero(r.totales.monto, moneda)} />
          </section>

          {r.grupos.length === 0 ? <Vacio icono="chart">No hay horas extra con estos filtros.</Vacio> : (
            <div className="tarjeta tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>{etiquetaGrupo}</th>
                    <th className="derecha">Registros</th>
                    <th className="derecha">Diurnas</th>
                    <th className="derecha">Nocturnas</th>
                    <th className="derecha">Total</th>
                    <th className="derecha">Monto</th>
                    {f.agrupar === 'DEPARTAMENTO' && <th className="derecha">Presupuesto</th>}
                  </tr>
                </thead>
                <tbody>
                  {r.grupos.map((g) => (
                    <tr key={g.clave}>
                      <td>
                        <span className="celda-doble">
                          <strong>{g.etiqueta}</strong>
                          {g.detalle && <span className="texto-suave">{g.detalle}</span>}
                          <span className="participacion"><span style={{ width: `${(Number(g.monto) / maxMonto) * 100}%` }} /></span>
                        </span>
                      </td>
                      <td data-label="Registros" className="tabular derecha">{g.registros}</td>
                      <td data-label="Diurnas" className="tabular derecha">{horas(g.horasDiurnas)}</td>
                      <td data-label="Nocturnas" className="tabular derecha">{horas(g.horasNocturnas)}</td>
                      <td data-label="Total" className="tabular derecha"><strong>{horas(g.horasTotales)}</strong></td>
                      <td data-label="Monto" className="tabular derecha"><strong>{dinero(g.monto, moneda)}</strong></td>
                      {f.agrupar === 'DEPARTAMENTO' && (
                        <td data-label="Presupuesto" className="tabular derecha">
                          {g.presupuesto ? (
                            <span className={`celda-doble ${Number(g.monto) > Number(g.presupuesto) ? 'texto-peligro' : ''}`}>
                              {dinero(g.presupuesto, moneda)}
                              <span className="texto-suave">{Math.round((g.monto / g.presupuesto) * 100)} % usado</span>
                            </span>
                          ) : '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="tabular derecha">{r.totales.registros}</td>
                    <td className="tabular derecha">{horas(r.totales.horasDiurnas)}</td>
                    <td className="tabular derecha">{horas(r.totales.horasNocturnas)}</td>
                    <td className="tabular derecha">{horas(r.totales.horasTotales)}</td>
                    <td className="tabular derecha">{dinero(r.totales.monto, moneda)}</td>
                    {f.agrupar === 'DEPARTAMENTO' && <td />}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {f.detalle && r.detalle.length > 0 && (
            <>
              <h2 className="subtitulo">Detalle ({r.detalle.length})</h2>
              <div className="tarjeta tabla-contenedor">
                <table className="tabla tabla-compacta">
                  <thead>
                    <tr><th>Fecha</th><th>Empleado</th><th>Horario</th><th>Tipo</th><th className="derecha">Horas</th><th className="derecha">Monto</th><th>Estado</th></tr>
                  </thead>
                  <tbody>
                    {r.detalle.map((x) => (
                      <tr key={x.id}>
                        <td className="tabular">{formatoFecha(x.fecha)}</td>
                        <td data-label="Empleado"><span className="celda-doble">{x.empleado}<span className="texto-suave">{x.departamento}</span></span></td>
                        <td data-label="Horario" className="tabular">{horario(x.horaInicio, x.horaFin)}</td>
                        <td data-label="Tipo"><TipoDiaChip tipo={x.tipoDia} /></td>
                        <td data-label="Horas" className="tabular derecha">{horas(x.horasTotales)}</td>
                        <td data-label="Monto" className="tabular derecha">{dinero(x.monto, moneda)}</td>
                        <td data-label="Estado"><EstadoBadge estado={x.estado} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}
