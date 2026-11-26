import { useState } from 'react'
import { miService, periodoService } from '../api/servicio'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import { Badge } from '../components/Insignias'
import ListaClase from '../components/ListaClase'
import Modal from '../components/Modal'
import { diasTexto, ESTADOS_SECCION, horario, MODALIDADES } from '../utils/formato'
import { useDatos } from '../utils/hooks'

export default function MisSeccionesPage({ notificar }) {
  const { datos: periodos } = useDatos(() => periodoService.listar(), [])
  const [periodoId, setPeriodoId] = useState('')
  const actual = periodos?.find((p) => p.actual)
  const elegido = periodoId || actual?.id
  const { datos: secciones, error, recargar } = useDatos(
    () => (elegido ? miService.secciones(elegido) : Promise.resolve(null)), [elegido])
  const [abierta, setAbierta] = useState(null)

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Mis secciones</h1>
          <p className="texto-suave">Registra las calificaciones y publícalas para que tus estudiantes las vean</p>
        </div>
        <div className="barra-filtros" style={{ marginBottom: 0 }}>
          <select value={elegido ?? ''} onChange={(e) => setPeriodoId(e.target.value)} aria-label="Período">
            {periodos?.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}{p.actual ? ' (actual)' : ''}</option>)}
          </select>
        </div>
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!secciones && !error && <Cargando />}
      {secciones?.length === 0 && <Vacio icono="clipboard">No tienes secciones asignadas en este período.</Vacio>}
      <div className="rejilla-tarjetas">
        {secciones?.map((s) => (
          <article key={s.id} className="tarjeta depto-tarjeta">
            <header>
              <span className="stat-icono"><Icon name="book" size={20} /></span>
              <div>
                <h3>{s.materiaCodigo}-{s.numero}</h3>
                <span className="texto-suave texto-chico">{s.materiaNombre}</span>
              </div>
            </header>
            <dl>
              <div><dt>Horario</dt><dd>{diasTexto(s.dias)} · {horario(s.horaInicio, s.horaFin)}</dd></div>
              <div><dt>Lugar</dt><dd>{s.aulaNombre ?? MODALIDADES[s.modalidad]}{s.recintoNombre && <small className="texto-suave"> · {s.recintoNombre}</small>}</dd></div>
              <div><dt>Estudiantes</dt><dd>{s.inscritos} de {s.cupo}</dd></div>
              <div><dt>Estado</dt><dd><Badge mapa={ESTADOS_SECCION} valor={s.estado} /></dd></div>
            </dl>
            <footer>
              <button className="btn btn-primario btn-chico" onClick={() => setAbierta(s)}><Icon name="edit" size={14} /> Lista y calificaciones</button>
            </footer>
          </article>
        ))}
      </div>

      {abierta && (
        <Modal titulo={`${abierta.materiaCodigo}-${abierta.numero} · ${abierta.materiaNombre}`} subtitulo={`Período ${abierta.periodoCodigo}`}
          ancho="grande" onClose={() => { setAbierta(null); recargar() }}>
          <ListaClase seccion={abierta} notificar={notificar} />
        </Modal>
      )}
    </>
  )
}
