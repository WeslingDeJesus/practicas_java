import { anuncioService, asistenteService, campusService, eventoService, miService, resumenService } from '../api/servicio'
import { Cargando, ErrorCarga } from '../components/Campo'
import { BarrasRanking, Medidor, StatCard } from '../components/Graficos'
import Icon from '../components/Icon'
import {
  diasTexto, formatoFecha, formatoFechaCorta, formatoFechaLarga, horario, indice, TIPOS_EVENTO,
} from '../utils/formato'
import { ROL, useDatos, useSesion } from '../utils/hooks'

const saludo = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export default function InicioPage() {
  const { usuario } = useSesion()
  return (
    <>
      <header className="cabecera">
        <div>
          <h1>{saludo()}, {usuario.nombre.split(' ')[0]}</h1>
          <p className="texto-suave primera-mayuscula">{formatoFechaLarga(new Date().toISOString())}</p>
        </div>
        <a className="btn btn-secundario" href="#/asistente"><Icon name="sparkles" size={16} /> Preguntar al asistente</a>
      </header>
      {usuario.rol === ROL.ESTUDIANTE && <InicioEstudiante />}
      {usuario.rol === ROL.DOCENTE && <InicioDocente />}
      {usuario.rol === ROL.ADMIN && <InicioAdmin />}
    </>
  )
}

const DIA_HOY = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'][new Date().getDay()]

function InicioEstudiante() {
  const { datos: r, error, recargar } = useDatos(() => miService.resumen(), [])
  const { datos: clases } = useDatos(() => miService.inscripciones(), [])
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!r) return <Cargando />
  const hoy = (clases ?? []).filter((c) => c.estado === 'INSCRITA' && c.dias?.split(',').includes(DIA_HOY))
    .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))

  return (
    <>
      <div className="stats">
        <StatCard icono="star" etiqueta="Índice acumulado" valor={indice(r.indice)} nota={r.condicion} destacado href="#/calificaciones" />
        <StatCard icono="checkCircle" etiqueta="Créditos aprobados" valor={r.creditosAprobados} nota={`de ${r.creditosCarrera} de la carrera`} />
        <StatCard icono="book" etiqueta="Materias en curso" valor={r.materiasEnCurso} nota={`${r.materiasAprobadas} aprobadas · ${r.materiasReprobadas} reprobadas`} href="#/horario" />
        <StatCard icono="graduation" etiqueta="Carrera" valor={r.carreraCodigo} nota={r.carreraNombre} />
      </div>
      <div className="rejilla">
        <section className="tarjeta panel">
          <div className="panel-titulo">
            <div><h3>Tus clases de hoy</h3><p className="texto-suave">{r.recintoNombre}</p></div>
            <a className="btn-enlace" href="#/horario">Ver horario</a>
          </div>
          {hoy.length === 0
            ? <p className="texto-suave vacio">No tienes clases hoy.</p>
            : (
              <ul className="lista-simple">
                {hoy.map((c) => (
                  <li key={c.id} className="fila-lista">
                    <div><strong>{c.materiaCodigo}</strong> {c.materiaNombre}<br />
                      <small className="texto-suave">{horario(c.horaInicio, c.horaFin)} · {c.aulaNombre ?? 'Virtual'}</small></div>
                  </li>
                ))}
              </ul>
            )}
        </section>
        <section className="tarjeta panel">
          <div className="panel-titulo"><div><h3>Avance en la carrera</h3><p className="texto-suave">Créditos aprobados frente al total</p></div></div>
          <Medidor etiqueta={r.carreraNombre} valor={r.creditosAprobados} maximo={r.creditosCarrera}
            texto={`${r.avance} %`} nota={`Ingreso: ${r.periodoIngreso ?? '—'}`} />
          <div className="separador" />
          <h3>Índice por período</h3>
          <BarrasRanking datos={(r.evolucion ?? []).map((p) => ({ etiqueta: p.periodoCodigo, total: Number(p.indice) }))}
            formato={(v) => v.toFixed(2)} vacio="Aún no tienes calificaciones finales." />
        </section>
        <Proximos />
        <UltimosAnuncios />
      </div>
    </>
  )
}

function InicioDocente() {
  const { datos: r, error, recargar } = useDatos(() => miService.resumen(), [])
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!r) return <Cargando />
  return (
    <>
      <div className="stats">
        <StatCard icono="clipboard" etiqueta="Secciones este período" valor={r.secciones} nota={r.periodoActualNombre} destacado href="#/mis-secciones" />
        <StatCard icono="users" etiqueta="Estudiantes" valor={r.estudiantes} nota="inscritos en tus secciones" />
        <StatCard icono="edit" etiqueta="Notas finales pendientes" valor={r.calificacionesPendientes} nota="sin nota final" href="#/mis-secciones" />
        <StatCard icono="megaphone" etiqueta="Sin publicar" valor={r.sinPublicar} nota="calificaciones registradas" />
      </div>
      <div className="rejilla">
        <section className="tarjeta panel">
          <div className="panel-titulo"><div><h3>Tus secciones</h3><p className="texto-suave">{r.periodoActual}</p></div>
            <a className="btn-enlace" href="#/mis-secciones">Calificar</a></div>
          <ul className="lista-simple">
            {r.seccionesActuales.map((s) => (
              <li key={s.id} className="fila-lista">
                <div><strong>{s.materiaCodigo}-{s.numero}</strong> {s.materiaNombre}<br />
                  <small className="texto-suave">{diasTexto(s.dias)} · {horario(s.horaInicio, s.horaFin)} · {s.aulaNombre ?? 'Virtual'} · {s.inscritos} estudiantes</small></div>
              </li>
            ))}
          </ul>
        </section>
        <Proximos />
        <UltimosAnuncios />
      </div>
    </>
  )
}

function InicioAdmin() {
  const { datos: r, error, recargar } = useDatos(() => resumenService.admin(), [])
  const { datos: campus } = useDatos(() => campusService.resumen(), [])
  const { datos: ia } = useDatos(() => asistenteService.estadisticas(), [])
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!r) return <Cargando />
  const totalLiterales = r.literales.reduce((s, l) => s + Number(l.total), 0)
  return (
    <>
      <div className="stats">
        <StatCard icono="users" etiqueta="Estudiantes activos" valor={r.estudiantesActivos} nota={`${r.estudiantesTotal} registrados`} destacado href="#/estudiantes" />
        <StatCard icono="briefcase" etiqueta="Docentes activos" valor={r.docentesActivos} nota={`${r.carreras} carreras · ${r.materias} materias`} href="#/docentes" />
        <StatCard icono="list" etiqueta={`Período ${r.periodoActual ?? '—'}`} valor={r.seccionesActuales} nota={`secciones · ${r.inscripcionesActuales} inscripciones`} href="#/secciones" />
        <StatCard icono="plusCircle" etiqueta={`Inscripción ${r.periodoInscripcion ?? 'cerrada'}`} valor={r.estudiantesInscritosAbiertas ?? 0}
          nota={r.finInscripcion ? `estudiantes inscritos · cierra ${formatoFecha(r.finInscripcion)}` : 'no hay inscripción abierta'} />
      </div>
      <div className="rejilla">
        <section className="tarjeta panel">
          <div className="panel-titulo"><div><h3>Estudiantes por carrera</h3><p className="texto-suave">Activos e índice promedio</p></div></div>
          <BarrasRanking datos={r.porCarrera.map((c) => ({ clave: c.id, etiqueta: `${c.nombre} · índice ${indice(c.indicePromedio)}`, total: Number(c.estudiantes) }))}
            vacio="Sin datos" />
        </section>
        <section className="tarjeta panel">
          <div className="panel-titulo"><div><h3>Rendimiento del período {r.periodoActual}</h3><p className="texto-suave">Distribución de literales publicados</p></div></div>
          {totalLiterales === 0
            ? <p className="texto-suave vacio">Aún no hay calificaciones finales en el período actual.</p>
            : <BarrasRanking datos={r.literales.map((l) => ({ etiqueta: `Literal ${l.literal}`, total: Number(l.total) }))} />}
          <div className="separador" />
          <h3>Inscripciones por período</h3>
          <BarrasRanking datos={r.inscripcionesPorPeriodo.map((p) => ({ etiqueta: `${p.periodo} · ${p.estudiantes} estudiantes`, total: Number(p.inscripciones) }))} />
        </section>
        <section className="tarjeta panel">
          <div className="panel-titulo"><div><h3>Campus</h3><p className="texto-suave">Infraestructura activa</p></div><a className="btn-enlace" href="#/recintos">Ver mapa</a></div>
          {campus && (
            <div className="kpis">
              <div><p className="stat-etiqueta">Recintos</p><p className="stat-valor">{campus.recintos}</p></div>
              <div><p className="stat-etiqueta">Edificios</p><p className="stat-valor">{campus.edificios}</p></div>
              <div><p className="stat-etiqueta">Aulas</p><p className="stat-valor">{campus.aulas}</p></div>
              <div><p className="stat-etiqueta">Capacidad</p><p className="stat-valor">{campus.capacidadTotal}</p></div>
            </div>
          )}
          <div className="separador" />
          <h3>Asistente IA</h3>
          {ia && (
            <p className="texto-suave">{ia.preguntas} preguntas de {ia.usuarios} usuarios ({ia.preguntasSemana} esta semana) ·
              {' '}{ia.respuestasIa} con IA y {ia.respuestasBasicas} en modo básico · {ia.valoracionesUtiles} 👍 / {ia.valoracionesNoUtiles} 👎</p>
          )}
        </section>
        <Proximos />
      </div>
    </>
  )
}

function Proximos() {
  const { datos: eventos } = useDatos(() => eventoService.proximos(45, 6), [])
  return (
    <section className="tarjeta panel">
      <div className="panel-titulo"><div><h3>Próximas fechas</h3><p className="texto-suave">Calendario académico</p></div><a className="btn-enlace" href="#/calendario">Calendario</a></div>
      {!eventos ? <Cargando /> : eventos.length === 0 ? <p className="texto-suave vacio">Sin eventos próximos.</p> : (
        <ul className="lista-simple">
          {eventos.map((e) => (
            <li key={e.id} className="fila-lista">
              <div>
                <strong>{e.titulo}</strong><br />
                <small className="texto-suave">
                  {formatoFechaCorta(e.fechaInicio)}{e.fechaFin !== e.fechaInicio && ` al ${formatoFechaCorta(e.fechaFin)}`}
                  {' · '}{TIPOS_EVENTO[e.tipo]?.etiqueta}{e.diasFaltantes > 0 && ` · en ${e.diasFaltantes} días`}
                </small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function UltimosAnuncios() {
  const { datos: anuncios } = useDatos(() => anuncioService.listar({ limite: 4 }), [])
  return (
    <section className="tarjeta panel">
      <div className="panel-titulo"><div><h3>Anuncios</h3><p className="texto-suave">Lo más reciente</p></div><a className="btn-enlace" href="#/anuncios">Ver todos</a></div>
      {!anuncios ? <Cargando /> : (
        <ul className="lista-simple">
          {anuncios.map((a) => (
            <li key={a.id} className="fila-lista">
              <div>{a.fijado && <Icon name="star" size={13} className="texto-dorado" />} <strong>{a.titulo}</strong><br />
                <small className="texto-suave">{a.contenido.slice(0, 110)}{a.contenido.length > 110 && '…'}</small></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

