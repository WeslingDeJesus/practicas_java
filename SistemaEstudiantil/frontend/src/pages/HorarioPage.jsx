import { useState } from 'react'
import { miService, periodoService } from '../api/servicio'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import HorarioSemanal from '../components/HorarioSemanal'
import Icon from '../components/Icon'
import { Badge, Literal } from '../components/Insignias'
import { diasTexto, ESTADOS_PERIODO, horario, MODALIDADES, SITUACIONES } from '../utils/formato'
import { useDatos } from '../utils/hooks'

export default function HorarioPage({ params }) {
  const { datos: periodos } = useDatos(() => periodoService.listar(), [])
  const [periodoId, setPeriodoId] = useState(params?.periodoId ?? '')
  const { datos: materias, error, recargar } = useDatos(() => miService.inscripciones(periodoId || undefined), [periodoId])
  const visibles = periodos?.filter((p) => p.estado !== 'PLANIFICADO') ?? []
  const periodo = periodos?.find((p) => (periodoId ? String(p.id) === String(periodoId) : p.actual))
  const activas = materias?.filter((m) => m.estado === 'INSCRITA') ?? []

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Mi horario</h1>
          <p className="texto-suave">{periodo ? `${periodo.nombre} (${periodo.codigo})` : 'Período en curso'}</p>
        </div>
        <div className="cabecera-acciones barra-filtros" style={{ marginBottom: 0 }}>
          {periodo && <Badge mapa={ESTADOS_PERIODO} valor={periodo.estado} />}
          <select value={periodoId} onChange={(e) => setPeriodoId(e.target.value)} aria-label="Período">
            <option value="">Período en curso</option>
            {visibles.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
          </select>
        </div>
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!materias && !error && <Cargando />}
      {materias?.length === 0 && <Vacio icono="calendar">No tienes materias inscritas en este período.</Vacio>}

      {activas.length > 0 && (
        <HorarioSemanal clases={activas.map((m) => ({
          id: m.id, dias: m.dias, horaInicio: m.horaInicio, horaFin: m.horaFin,
          titulo: `${m.materiaCodigo} ${m.materiaNombre}`, detalle: m.aulaNombre ?? 'Virtual',
        }))} />
      )}

      {materias?.length > 0 && (
        <section className="tarjeta tabla-contenedor mt">
          <table className="tabla">
            <thead><tr><th>Materia</th><th>Días y hora</th><th>Lugar</th><th>Docente</th><th className="num">Créd.</th><th className="num">Nota</th><th>Estado</th></tr></thead>
            <tbody>
              {materias.map((m) => (
                <tr key={m.id} className={m.estado === 'RETIRADA' ? 'fila-inactiva' : ''}>
                  <td><strong>{m.materiaCodigo}</strong> {m.materiaNombre}<br /><small className="texto-suave">Sección {m.numero} · {MODALIDADES[m.modalidad]}</small></td>
                  <td>{diasTexto(m.dias)}<br /><small className="texto-suave">{horario(m.horaInicio, m.horaFin)}</small></td>
                  <td>
                    {m.aulaNombre ?? 'Virtual'}<br />
                    <small className="texto-suave">{m.recintoNombre}</small>
                    {m.aulaId && <> · <a className="btn-enlace" href={`#/recintos?aula=${m.aulaId}`}><Icon name="mapPin" size={12} /> Ver en el mapa</a></>}
                  </td>
                  <td>{m.docenteNombre ?? '—'}</td>
                  <td className="num">{m.creditos}</td>
                  <td className="num">{m.notaFinal != null ? <>{Number(m.notaFinal)} <Literal valor={m.literal} /></> : '—'}</td>
                  <td><Badge mapa={SITUACIONES} valor={m.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  )
}
