import { claseLiteral, ROLES } from '../utils/formato'

/** Insignia de estado según un catálogo { VALOR: { etiqueta, clase } }. */
export function Badge({ mapa, valor }) {
  const e = mapa[valor] ?? { etiqueta: valor, clase: '' }
  return <span className={`badge ${e.clase}`}>{e.etiqueta}</span>
}

export function RolChip({ rol }) {
  const r = ROLES[rol] ?? { etiqueta: rol, clase: '' }
  return <span className={`chip ${r.clase}`}>{r.etiqueta}</span>
}

/** Literal de una calificación (A, B, C, D, F o R) con su color. */
export function Literal({ valor }) {
  if (!valor) return <span className="texto-suave">—</span>
  return <span className={`literal ${claseLiteral(valor)}`}>{valor}</span>
}
