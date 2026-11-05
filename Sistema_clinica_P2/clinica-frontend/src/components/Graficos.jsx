import Icon from './Icon'
import { nombreMes } from '../utils/formato'

export function StatCard({ icono, etiqueta, valor, nota }) {
  return (
    <div className="tarjeta stat">
      <span className="stat-icono"><Icon name={icono} size={20} /></span>
      <div>
        <p className="stat-etiqueta">{etiqueta}</p>
        <p className="stat-valor">{valor}</p>
        {nota && <p className="stat-nota">{nota}</p>}
      </div>
    </div>
  )
}

/** Columnas por mes: una sola serie, valor directo en el mes actual y tooltip al pasar el ratón. */
export function GraficoMeses({ datos, unidad = ['consulta', 'consultas'] }) {
  const max = Math.max(1, ...datos.map((d) => d.total))
  return (
    <div className="columnas" role="img" aria-label={`${unidad[1]} por mes`}>
      {datos.map((d, i) => {
        const actual = i === datos.length - 1
        return (
          <div key={d.etiqueta} className="columna" tabIndex={0}>
            <span className="tooltip">
              <strong>{d.total}</strong> {d.total === 1 ? unidad[0] : unidad[1]} · {nombreMes(d.etiqueta, true)}
            </span>
            <div className="columna-pista">
              {actual && <span className="columna-valor">{d.total}</span>}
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
export function BarrasRanking({ datos, vacio }) {
  if (datos.length === 0) return <p className="texto-suave vacio">{vacio}</p>
  const max = Math.max(...datos.map((d) => d.total))
  return (
    <ul className="barras">
      {datos.map((d) => (
        <li key={d.etiqueta} title={`${d.etiqueta}: ${d.total}`}>
          <div className="barras-fila">
            <span>{d.etiqueta}</span>
            <strong>{d.total}</strong>
          </div>
          <div className="barras-pista">
            <div className="barras-barra" style={{ width: `${(d.total / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
