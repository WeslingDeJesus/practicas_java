import { DIAS, formatoHora } from '../utils/formato'

const COLORES = ['#0f6b63', '#2563eb', '#7c3aed', '#c2410c', '#0891b2', '#be185d', '#4d7c0f', '#b45309']
const ALTO_HORA = 52

const minutos = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/**
 * Cuadrícula semanal (lunes a sábado). clases: [{ id, dias: 'LU,MI', horaInicio, horaFin, titulo, detalle }]
 */
export default function HorarioSemanal({ clases }) {
  const inicio = Math.min(7 * 60, ...clases.map((c) => minutos(c.horaInicio)))
  const fin = Math.max(18 * 60, ...clases.map((c) => minutos(c.horaFin)))
  const horaInicial = Math.floor(inicio / 60)
  const horas = Array.from({ length: Math.ceil(fin / 60) - horaInicial }, (_, i) => horaInicial + i)
  const alto = horas.length * ALTO_HORA
  const hoy = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'][new Date().getDay()]
  const colores = new Map()
  clases.forEach((c) => { if (!colores.has(c.titulo)) colores.set(c.titulo, COLORES[colores.size % COLORES.length]) })

  return (
    <div className="horario-semana" role="table" aria-label="Horario semanal">
      <div className="horario-dia" />
      {DIAS.map((d) => <div key={d.id} className={`horario-dia ${d.id === hoy ? 'hoy' : ''}`} role="columnheader">{d.largo}</div>)}
      <div className="horario-horas" style={{ height: alto }}>
        {horas.map((h, i) => <span key={h} style={{ top: i * ALTO_HORA + 8 }}>{formatoHora(`${h}:00`)}</span>)}
      </div>
      {DIAS.map((d) => (
        <div key={d.id} className={`horario-columna ${d.id === hoy ? 'hoy' : ''}`}
          style={{ height: alto, backgroundSize: `100% ${ALTO_HORA}px` }}>
          {clases.filter((c) => c.dias.split(',').includes(d.id)).map((c) => {
            const top = ((minutos(c.horaInicio) - horaInicial * 60) / 60) * ALTO_HORA
            const altura = ((minutos(c.horaFin) - minutos(c.horaInicio)) / 60) * ALTO_HORA
            return (
              <div key={c.id} className="clase" style={{ top: top + 1, height: altura - 2, background: colores.get(c.titulo) }}
                title={`${c.titulo}\n${formatoHora(c.horaInicio)} – ${formatoHora(c.horaFin)}\n${c.detalle ?? ''}`}>
                <strong>{c.titulo}</strong>
                <span>{formatoHora(c.horaInicio)} – {formatoHora(c.horaFin)}</span>
                {c.detalle && <span>{c.detalle}</span>}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
