import { useState } from 'react'
import { reporteService } from '../api/clinicaService'
import AgendaLista from '../components/AgendaLista'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import { BarrasRanking, GraficoMeses, StatCard } from '../components/Graficos'
import Icon from '../components/Icon'
import ModalesClinicos from '../components/ModalesClinicos'
import { ESTADOS_CITA, fechaISO, formatoFechaLarga } from '../utils/formato'
import { useDatos } from '../utils/hooks'

const saludo = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export default function InicioPage({ notificar }) {
  const { datos: r, error, recargar } = useDatos(() => reporteService.resumen(), [])
  const [modal, setModal] = useState(null)

  const pendientesHoy = r?.agendaHoy.filter((c) => c.estado === 'PROGRAMADA' || c.estado === 'CONFIRMADA').length ?? 0
  const totalCitasMes = r?.citasPorEstado.reduce((s, e) => s + e.total, 0) ?? 0

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>{saludo()}</h1>
          <p className="texto-suave primera-mayuscula">{formatoFechaLarga(fechaISO())}</p>
        </div>
        <div className="cabecera-acciones">
          <button className="btn btn-secundario" onClick={() => setModal({ tipo: 'paciente' })}>
            <Icon name="userPlus" size={17} /> Nuevo paciente
          </button>
          <button className="btn btn-primario" onClick={() => setModal({ tipo: 'cita' })}>
            <Icon name="plus" size={17} /> Agendar cita
          </button>
        </div>
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!r && !error && <Cargando />}

      {r && (
        <>
          <section className="stats">
            <StatCard icono="calendar" etiqueta="Citas de hoy" valor={r.citasHoy} nota={`${pendientesHoy} por atender`} />
            <StatCard icono="users" etiqueta="Pacientes" valor={r.totalPacientes} nota={`${r.pacientesNuevosMes} nuevos este mes`} />
            <StatCard icono="stethoscope" etiqueta="Consultas del mes" valor={r.consultasMes} nota={`${r.medicosActivos} médicos activos`} />
            <StatCard icono="pill" etiqueta="Recetas del mes" valor={r.recetasMes} />
          </section>

          <section className="rejilla">
            <div className="tarjeta panel ancho">
              <div className="panel-titulo">
                <div>
                  <h3>Agenda de hoy</h3>
                  <p className="texto-suave">{r.agendaHoy.length} {r.agendaHoy.length === 1 ? 'cita' : 'citas'} programadas</p>
                </div>
                <a className="btn-enlace" href="#/citas">Ver agenda completa →</a>
              </div>
              {r.agendaHoy.length === 0
                ? <Vacio icono="calendar">No hay citas para hoy.</Vacio>
                : <AgendaLista citas={r.agendaHoy} setModal={setModal} notificar={notificar} onCambio={recargar} />}
            </div>

            <div className="tarjeta panel ancho">
              <div className="panel-titulo">
                <div>
                  <h3>Consultas por mes</h3>
                  <p className="texto-suave">Pacientes atendidos en los últimos 6 meses</p>
                </div>
                <a className="btn btn-secundario btn-chico" href={reporteService.urlCsvPacientes} download>
                  <Icon name="download" size={15} /> Pacientes CSV
                </a>
              </div>
              <GraficoMeses datos={r.consultasPorMes} />
            </div>

            <div className="tarjeta panel">
              <h3>Consultas por especialidad</h3>
              <p className="texto-suave">Últimos 6 meses</p>
              <BarrasRanking datos={r.consultasPorEspecialidad} vacio="Aún no hay consultas registradas." />
            </div>

            <div className="tarjeta panel">
              <h3>Diagnósticos frecuentes</h3>
              <p className="texto-suave">Últimos 6 meses</p>
              <BarrasRanking datos={r.diagnosticosFrecuentes} vacio="Aún no hay diagnósticos registrados." />
            </div>

            <div className="tarjeta panel ancho">
              <h3>Citas de este mes</h3>
              <p className="texto-suave">{totalCitasMes} en total, por estado</p>
              <ul className="estados-mes">
                {r.citasPorEstado.map((e) => (
                  <li key={e.etiqueta}>
                    <span className={`punto estado-${ESTADOS_CITA[e.etiqueta].clase}`} />
                    <span>{ESTADOS_CITA[e.etiqueta].etiqueta}</span>
                    <strong>{e.total}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      <ModalesClinicos modal={modal} setModal={setModal} notificar={notificar} onCambio={recargar} />
    </>
  )
}
