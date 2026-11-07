import Icon from './Icon'
import { nombreMes } from '../utils/formato'

export function StatCard({ icono, etiqueta, valor, nota, destacado = false, href }) {
  const contenido = (
    <>
      <span className="stat-icono"><Icon name={icono} size={20} /></span>
      <div>
        <p className="stat-etiqueta">{etiqueta}</p>
        <p className="stat-valor">{valor}</p>
        {nota && <p className="stat-nota">{nota}</p>}
      </div>
    </>
  )
  const clase = `tarjeta stat ${destacado ? 'stat-destacado' : ''}`
  return href ? <a className={clase} href={href}>{contenido}</a> : <div className={clase}>{contenido}</div>
}

/** Columnas por mes: una sola serie, valor directo en el mes actual y tooltip al pasar el ratón. */
export function GraficoMeses({ datos, formato = (v) => v, detalle }) {
  const max = Math.max(1, ...datos.map((d) => d.total))
  return (
    <div className="columnas" role="img" aria-label="Horas extra por mes">
      {datos.map((d, i) => {
        const actual = i === datos.length - 1
        return (
          <div key={d.etiqueta} className="columna" tabIndex={0}>
            <span className="tooltip">
              <strong>{formato(d.total)}</strong> · {nombreMes(d.etiqueta, true)}{detalle && <> · {detalle(d)}</>}
            </span>
            <div className="columna-pista">
              {actual && <span className="columna-valor">{formato(d.total)}</span>}
              <div className={`columna-barra ${d.total === 0 ? 'cero' : ''}`} style={{ height: `${(d.total / max) * 100}%` }} />
            </div>
            <span className={`columna-mes ${actual ? 'actual' : ''}`}>{nombreMes(d.etiqueta)}</span>
          </div>
        )
      })}
    </div>
  )
}

/** Barras horizontales ordenadas (ranking). */
export function BarrasRanking({ datos, vacio, formato = (v) => v }) {
  if (datos.length === 0) return <p className="texto-suave vacio">{vacio}</p>
  const max = Math.max(...datos.map((d) => d.total)) || 1
  return (
    <ul className="barras">
      {datos.map((d) => (
        <li key={d.clave ?? d.etiqueta} title={`${d.etiqueta}: ${formato(d.total)}`}>
          <div className="barras-fila">
            <span>{d.etiqueta}</span>
            <strong className="tabular">{formato(d.total)}</strong>
          </div>
          <div className="barras-pista">
            <div className="barras-barra" style={{ width: `${(d.total / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Consumo frente a un tope (presupuesto o límite de horas). Se tiñe de aviso al 80 % y de peligro al pasarlo. */
export function Medidor({ etiqueta, valor, maximo, texto, nota }) {
  const pct = maximo > 0 ? (valor / maximo) * 100 : 0
  const nivel = pct > 100 ? 'excedido' : pct >= 80 ? 'alto' : ''
  return (
    <div className={`medidor ${nivel}`}>
      <div className="medidor-fila">
        <span>{etiqueta}</span>
        <strong className="tabular">{texto}</strong>
      </div>
      <div className="medidor-pista" role="meter" aria-valuemin={0} aria-valuemax={maximo} aria-valuenow={valor} aria-label={etiqueta}>
        <div className="medidor-barra" style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      {nota && <small className="texto-suave">{nota}</small>}
    </div>
  )
}
