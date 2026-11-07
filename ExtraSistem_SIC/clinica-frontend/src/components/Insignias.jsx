import { ESTADOS, TIPOS_DIA } from '../utils/formato'

export function EstadoBadge({ estado }) {
  const e = ESTADOS[estado] ?? { etiqueta: estado, clase: '' }
  return <span className={`badge ${e.clase}`}>{e.etiqueta}</span>
}

export function TipoDiaChip({ tipo }) {
  const t = TIPOS_DIA[tipo] ?? { etiqueta: tipo, clase: '' }
  return <span className={`chip ${t.clase}`}>{t.etiqueta}</span>
}
