import { useState } from 'react'
import { reporteService } from '../api/servicio'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import DetalleHoraExtra from '../components/DetalleHoraExtra'
import { BarrasRanking, GraficoMeses, Medidor, StatCard } from '../components/Graficos'
import HoraExtraForm from '../components/HoraExtraForm'
import Icon from '../components/Icon'
import { EstadoBadge } from '../components/Insignias'
import Modal from '../components/Modal'
import { dinero, ESTADOS, fechaISO, formatoFechaCorta, formatoFechaLarga, horario, horas, iniciales } from '../utils/formato'
import { NIVEL, useDatos, useSesion } from '../utils/hooks'

const saludo = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export default function InicioPage({ notificar }) {
  const { usuario, config, puede } = useSesion()
  const { datos: r, error, recargar } = useDatos(() => reporteService.resumen(), [])
  const [registrando, setRegistrando] = useState(false)
  const [detalle, setDetalle] = useState(null)
  const moneda = config?.moneda ?? 'RD$'
  const puedeRegistrar = Boolean(usuario.empleadoId) || puede(NIVEL.SUPERVISOR)

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>{saludo()}, {usuario.nombre.split(' ')[0]}</h1>
          <p className="texto-suave primera-mayuscula">{formatoFechaLarga(fechaISO())} · {r?.alcance ?? usuario.rolEtiqueta}</p>
        </div>
        <div className="cabecera-acciones">
          {puede(NIVEL.SUPERVISOR) && (
            <a className="btn btn-secundario" href="#/aprobaciones"><Icon name="checkSquare" size={17} /> Aprobaciones</a>
          )}
          {puedeRegistrar && (
            <button className="btn btn-primario" onClick={() => setRegistrando(true)}><Icon name="plus" size={17} /> Registrar horas</button>
          )}
        </div>
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!r && !error && <Cargando />}

      {r && (
        <>
          <section className="stats">
            <StatCard icono="clock" etiqueta="Horas extra del mes" valor={horas(r.horasMes)} nota={`${r.registrosMes} registros · ${r.empleadosConHoras} empleados`} />
            <StatCard icono="wallet" etiqueta="Costo del mes" valor={dinero(r.montoMes, moneda)} nota="Sin rechazadas ni anuladas" />
            {puede(NIVEL.SUPERVISOR)
              ? <StatCard icono="checkSquare" etiqueta="Por aprobar" valor={r.pendientesPorAprobar} nota="Esperan tu decisión" destacado={r.pendientesPorAprobar > 0} href="#/aprobaciones" />
              : <StatCard icono="send" etiqueta="Mis solicitudes en trámite" valor={r.misPendientes} nota="Pendientes de aprobación" href="#/horas" />}
            {r.miConsumo
              ? <StatCard icono="activity" etiqueta="Mis horas este mes" valor={horas(r.miConsumo.horasMes)} nota={dinero(r.miConsumo.montoMes, moneda)} />
              : <StatCard icono="users" etiqueta="Empleados con horas" valor={r.empleadosConHoras} nota="Este mes" />}
          </section>

          <section className="rejilla">
            {r.miConsumo && (
              <div className="tarjeta panel">
                <h3>Mis límites</h3>
                <p className="texto-suave">Horas acumuladas frente a los topes configurados</p>
                <div className="medidores">
                  <Medidor etiqueta="Hoy" valor={r.miConsumo.horasDia} maximo={r.miConsumo.maxDia} texto={`${horas(r.miConsumo.horasDia)} de ${horas(r.miConsumo.maxDia)}`} />
                  <Medidor etiqueta="Esta semana" valor={r.miConsumo.horasSemana} maximo={r.miConsumo.maxSemana} texto={`${horas(r.miConsumo.horasSemana)} de ${horas(r.miConsumo.maxSemana)}`} />
                  <Medidor etiqueta="Este mes" valor={r.miConsumo.horasMes} maximo={r.miConsumo.maxMes} texto={`${horas(r.miConsumo.horasMes)} de ${horas(r.miConsumo.maxMes)}`} />
                </div>
              </div>
            )}

            <div className={`tarjeta panel ${r.miConsumo ? '' : 'ancho'}`}>
              <div className="panel-titulo">
                <div>
                  <h3>Horas extra por mes</h3>
                  <p className="texto-suave">Últimos 6 meses · {r.alcance.toLowerCase()}</p>
                </div>
                <a className="btn-enlace" href="#/reportes">Ver reportes →</a>
              </div>
              <GraficoMeses datos={r.porMes} formato={horas} detalle={(d) => dinero(d.monto, moneda)} />
            </div>

            {r.porDepartamento.length > 0 && (
              <div className="tarjeta panel">
                <h3>Costo por departamento</h3>
                <p className="texto-suave">Este mes frente al presupuesto mensual</p>
                <div className="medidores">
                  {r.porDepartamento.map((d) => (
                    <Medidor key={d.clave} etiqueta={d.etiqueta} valor={Number(d.monto)} maximo={Number(d.presupuesto ?? 0)}
                      texto={dinero(d.monto, moneda)}
                      nota={d.presupuesto ? `${Math.round((d.monto / d.presupuesto) * 100)} % de ${dinero(d.presupuesto, moneda)} · ${horas(d.total)}` : `Sin presupuesto · ${horas(d.total)}`} />
                  ))}
                </div>
              </div>
            )}

            {puede(NIVEL.SUPERVISOR) && (
              <div className="tarjeta panel">
                <h3>Empleados con más horas</h3>
                <p className="texto-suave">Este mes</p>
                <BarrasRanking datos={r.topEmpleados} formato={horas} vacio="Aún no hay horas registradas este mes." />
              </div>
            )}

            <div className="tarjeta panel">
              <h3>Distribución del mes</h3>
              <p className="texto-suave">Horas según el recargo aplicado</p>
              <BarrasRanking datos={r.distribucion.filter((d) => d.total > 0)} formato={horas} vacio="Sin horas este mes." />
            </div>

            <div className={`tarjeta panel ${puede(NIVEL.SUPERVISOR) ? 'ancho' : ''}`}>
              <h3>Solicitudes del mes por estado</h3>
              <ul className="estados-mes">
                {r.porEstado.map((e) => (
                  <li key={e.clave}>
                    <span className={`punto ${ESTADOS[e.clave].clase}`} />
                    <span>{ESTADOS[e.clave].etiqueta}</span>
                    <strong>{e.total}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div className="tarjeta panel ancho">
              <div className="panel-titulo">
                <div>
                  <h3>Actividad reciente</h3>
                  <p className="texto-suave">Últimas solicitudes registradas</p>
                </div>
                <a className="btn-enlace" href="#/horas">Ver todas →</a>
              </div>
              {r.recientes.length === 0 ? <Vacio icono="clock">Aún no hay solicitudes.</Vacio> : (
                <ul className="lista-simple">
                  {r.recientes.map((h) => (
                    <li key={h.id}>
                      <button className="fila-boton" onClick={() => setDetalle(h.id)}>
                        <span className="avatar">{iniciales(h.empleado.nombreCompleto)}</span>
                        <span className="celda-doble">
                          <strong>{h.empleado.nombreCompleto}</strong>
                          <span className="texto-suave">{formatoFechaCorta(h.fecha)} · {horario(h.horaInicio, h.horaFin)}</span>
                        </span>
                        <span className="tabular derecha">{horas(h.horasTotales)}<span className="texto-suave texto-chico">{dinero(h.monto, moneda)}</span></span>
                        <EstadoBadge estado={h.estado} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}

      {registrando && (
        <Modal titulo="Registrar horas extra" subtitulo="Se enviarán a aprobación del supervisor" onClose={() => setRegistrando(false)} ancho="grande">
          <HoraExtraForm onCancelar={() => setRegistrando(false)}
            onGuardado={() => { setRegistrando(false); notificar('Horas registradas y enviadas a aprobación'); recargar() }} />
        </Modal>
      )}
      {detalle && <DetalleHoraExtra id={detalle} onClose={() => setDetalle(null)} onCambio={recargar} notificar={notificar} />}
    </>
  )
}
