import { useEffect } from 'react'
import { reporteService } from '../api/servicio'
import { Cargando, ErrorCarga } from '../components/Campo'
import Icon from '../components/Icon'
import { dinero, ESTADOS, formatoFecha, formatoFechaHora, horario, horas, TIPOS_DIA } from '../utils/formato'
import { useDatos } from '../utils/hooks'

const COLUMNA = { EMPLEADO: 'Empleado', DEPARTAMENTO: 'Departamento', MES: 'Mes', TIPO: 'Tipo de día', ESTADO: 'Estado' }

/** Reporte en formato carta, listo para imprimir o guardar como PDF (#/imprimir/reporte?…). */
export default function ReporteImpresoPage({ params }) {
  const consulta = { ...params, detalle: params.detalle === 'true' }
  const { datos: r, error, recargar } = useDatos(() => reporteService.horas(consulta), [JSON.stringify(params)])

  useEffect(() => {
    if (r) document.title = `Reporte de horas extra ${r.desde} a ${r.hasta}`
  }, [r])

  if (error) return <div className="pagina-impresion"><ErrorCarga mensaje={error} onReintentar={recargar} /></div>
  if (!r) return <div className="pagina-impresion"><Cargando /></div>

  const m = r.moneda
  return (
    <div className="pagina-impresion">
      <div className="barra-impresion no-imprimir">
        <span className="texto-suave">Usa "Guardar como PDF" en el diálogo de impresión para obtener el archivo.</span>
        <button className="btn btn-primario" onClick={() => window.print()}><Icon name="printer" size={16} /> Imprimir</button>
      </div>

      <article className="hoja-reporte">
        <header className="hr-cabecera">
          <img className="hr-logo-img" src="/logo.png" alt="" />
          <div className="hr-clinica">
            <h1>{r.empresa}</h1>
            <p>{r.rnc && `RNC ${r.rnc}`}</p>
          </div>
          <div className="hr-folio">
            <span>Reporte de horas extra</span>
            <strong>{formatoFecha(r.desde)} — {formatoFecha(r.hasta)}</strong>
          </div>
        </header>

        <p className="hr-filtros">{r.filtros} · Agrupado por {COLUMNA[r.agrupacion]?.toLowerCase()}</p>

        <dl className="hr-totales">
          <div><dt>Registros</dt><dd>{r.totales.registros}</dd></div>
          <div><dt>Horas diurnas</dt><dd>{horas(r.totales.horasDiurnas)}</dd></div>
          <div><dt>Horas nocturnas</dt><dd>{horas(r.totales.horasNocturnas)}</dd></div>
          <div><dt>Horas totales</dt><dd>{horas(r.totales.horasTotales)}</dd></div>
          <div className="hr-total-monto"><dt>Monto total</dt><dd>{dinero(r.totales.monto, m)}</dd></div>
        </dl>

        <table className="hr-tabla">
          <thead>
            <tr>
              <th>{COLUMNA[r.agrupacion]}</th><th>Reg.</th><th>Diurnas</th><th>Nocturnas</th><th>Total</th><th>Monto</th>
              {r.agrupacion === 'DEPARTAMENTO' && <th>Presupuesto</th>}
            </tr>
          </thead>
          <tbody>
            {r.grupos.map((g) => (
              <tr key={g.clave}>
                <td>{g.etiqueta}{g.detalle && <small>{g.detalle}</small>}</td>
                <td>{g.registros}</td>
                <td>{horas(g.horasDiurnas)}</td>
                <td>{horas(g.horasNocturnas)}</td>
                <td>{horas(g.horasTotales)}</td>
                <td>{dinero(g.monto, m)}</td>
                {r.agrupacion === 'DEPARTAMENTO' && <td>{g.presupuesto ? dinero(g.presupuesto, m) : '—'}</td>}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td><td>{r.totales.registros}</td><td>{horas(r.totales.horasDiurnas)}</td>
              <td>{horas(r.totales.horasNocturnas)}</td><td>{horas(r.totales.horasTotales)}</td><td>{dinero(r.totales.monto, m)}</td>
              {r.agrupacion === 'DEPARTAMENTO' && <td />}
            </tr>
          </tfoot>
        </table>

        {r.detalle.length > 0 && (
          <>
            <h2 className="hr-subtitulo">Detalle de registros</h2>
            <table className="hr-tabla hr-detalle">
              <thead>
                <tr><th>#</th><th>Fecha</th><th>Empleado</th><th>Horario</th><th>Tipo</th><th>Horas</th><th>Monto</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {r.detalle.map((x) => (
                  <tr key={x.id}>
                    <td>{x.id}</td>
                    <td>{formatoFecha(x.fecha)}</td>
                    <td>{x.empleado}<small>{x.codigoEmpleado} · {x.departamento}</small></td>
                    <td>{horario(x.horaInicio, x.horaFin)}</td>
                    <td>{TIPOS_DIA[x.tipoDia].etiqueta}</td>
                    <td>{horas(x.horasTotales)}</td>
                    <td>{dinero(x.monto, m)}</td>
                    <td>{ESTADOS[x.estado].etiqueta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <footer className="hr-pie">
          <p className="hr-legal">Generado el {formatoFechaHora(r.generado)} por {r.generadoPor} · ExtraSistem SIC</p>
          <div className="hr-firmas">
            <div className="hr-firma"><div className="hr-linea" /><span>Preparado por</span></div>
            <div className="hr-firma"><div className="hr-linea" /><span>Aprobado por</span></div>
          </div>
        </footer>
      </article>
    </div>
  )
}
