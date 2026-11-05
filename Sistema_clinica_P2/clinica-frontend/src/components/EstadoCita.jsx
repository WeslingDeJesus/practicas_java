import { ESTADOS_CITA } from '../utils/formato'

export default function EstadoCita({ estado }) {
  const e = ESTADOS_CITA[estado] ?? { etiqueta: estado, clase: '' }
  return <span className={`badge estado-${e.clase}`}>{e.etiqueta}</span>
}
