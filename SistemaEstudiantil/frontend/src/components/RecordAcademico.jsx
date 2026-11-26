import { indice, numero, SITUACIONES } from '../utils/formato'
import { StatCard } from './Graficos'
import { Badge, Literal } from './Insignias'

/** Récord de notas por período con el resumen del índice (lo usan el estudiante y la administración). */
export default function RecordAcademico({ record }) {
  const r = record.resumen
  return (
    <>
      <div className="stats">
        <StatCard icono="star" etiqueta="Índice acumulado" valor={indice(r.indice)} nota={r.condicion} destacado />
        <StatCard icono="checkCircle" etiqueta="Créditos aprobados" valor={r.creditosAprobados} nota={`de ${r.creditosCarrera} · ${r.avance} % de avance`} />
        <StatCard icono="book" etiqueta="Materias aprobadas" valor={r.materiasAprobadas} nota={`${r.materiasReprobadas} reprobadas`} />
        <StatCard icono="clock" etiqueta="En curso" valor={r.materiasEnCurso} nota={r.carreraNombre} />
      </div>
      {record.periodos.length === 0 && <p className="texto-suave">Todavía no hay materias en el récord.</p>}
      {[...record.periodos].reverse().map((p) => (
        <section key={p.periodoCodigo} className="tarjeta tabla-contenedor periodo-record">
          <header>
            <div><h3>{p.periodoNombre}</h3><p className="texto-suave">{p.periodoCodigo}</p></div>
            <span className="chip">Índice del período: <strong>{indice(p.indice)}</strong></span>
          </header>
          <table className="tabla">
            <thead>
              <tr>
                <th>Materia</th><th className="num">Créd.</th><th className="num">1er parcial<br /><small>/25</small></th>
                <th className="num">2do parcial<br /><small>/25</small></th><th className="num">Prácticas<br /><small>/20</small></th>
                <th className="num">Final<br /><small>/30</small></th><th className="num">Nota</th><th className="num">Literal</th><th>Situación</th>
              </tr>
            </thead>
            <tbody>
              {p.materias.map((m) => (
                <tr key={m.inscripcionId} className={m.situacion === 'RETIRADA' ? 'fila-inactiva' : ''}>
                  <td><strong>{m.materiaCodigo}</strong> {m.materiaNombre}<br /><small className="texto-suave">Sección {m.seccion} · {m.docente ?? '—'}</small></td>
                  <td className="num">{m.creditos}</td>
                  <td className="num">{numero(m.primerParcial)}</td>
                  <td className="num">{numero(m.segundoParcial)}</td>
                  <td className="num">{numero(m.practicas)}</td>
                  <td className="num">{numero(m.examenFinal)}</td>
                  <td className="num"><strong>{numero(m.notaFinal)}</strong></td>
                  <td className="num"><Literal valor={m.literal} /></td>
                  <td><Badge mapa={SITUACIONES} valor={m.situacion} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  )
}
