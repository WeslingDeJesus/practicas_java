import { useMemo, useState } from 'react'
import { inscripcionService, leerError, miService } from '../api/servicio'
import { BotonesConfirmar, Buscador, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import { Medidor } from '../components/Graficos'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { diasTexto, formatoFecha, horario, MODALIDADES } from '../utils/formato'
import { useDatos } from '../utils/hooks'

export default function InscripcionPage({ notificar }) {
  const { datos, error, recargar } = useDatos(() => miService.oferta(), [])
  const [buscar, setBuscar] = useState('')
  const [soloDisponibles, setSoloDisponibles] = useState(false)
  const [trabajando, setTrabajando] = useState(null)
  const [porRetirar, setPorRetirar] = useState(null)

  const grupos = useMemo(() => {
    if (!datos) return []
    const inscritasMaterias = new Set(datos.inscritas.filter((i) => i.estado === 'INSCRITA').map((i) => i.materiaId))
    const q = buscar.trim().toLowerCase()
    const filtradas = datos.secciones
      .map((s) => ({ ...s, otraSeccion: !s.inscrito && inscritasMaterias.has(s.materiaId) }))
      .filter((s) => !q || `${s.materiaCodigo} ${s.materiaNombre} ${s.docenteNombre ?? ''}`.toLowerCase().includes(q))
      .filter((s) => !soloDisponibles || (!s.prerrequisitosPendientes && s.disponibles > 0 && !s.otraSeccion))
    const mapa = new Map()
    filtradas.forEach((s) => {
      if (!mapa.has(s.periodoSugerido)) mapa.set(s.periodoSugerido, [])
      mapa.get(s.periodoSugerido).push(s)
    })
    return [...mapa.entries()].sort(([a], [b]) => a - b)
  }, [datos, buscar, soloDisponibles])

  const inscribir = async (s) => {
    setTrabajando(s.seccionId)
    try {
      await inscripcionService.inscribir(s.seccionId)
      notificar(`Inscrito en ${s.materiaCodigo} ${s.materiaNombre}`)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setTrabajando(null)
    }
  }

  const retirar = async () => {
    const i = porRetirar
    setPorRetirar(null)
    try {
      await inscripcionService.retirar(i.id)
      notificar(`${i.materiaCodigo} retirada`)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!datos) return <Cargando />
  const p = datos.periodo
  if (!p) {
    return (
      <>
        <header className="cabecera"><div><h1>Inscripción</h1></div></header>
        <Vacio icono="calendar">No hay un período con la inscripción abierta. Consulta las fechas en el <a className="btn-enlace" href="#/calendario">calendario</a>.</Vacio>
      </>
    )
  }
  const inscritas = datos.inscritas.filter((i) => i.estado === 'INSCRITA')

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Inscripción {p.codigo}</h1>
          <p className="texto-suave">{p.nombre} · inscripción del {formatoFecha(p.inicioInscripcion)} al {formatoFecha(p.finInscripcion)} · clases desde el {formatoFecha(p.fechaInicio)}</p>
        </div>
        <div className="medidor-creditos">
          <Medidor etiqueta="Créditos inscritos" valor={Number(datos.creditosInscritos)} maximo={p.maxCreditos}
            texto={`${datos.creditosInscritos} / ${p.maxCreditos}`} />
        </div>
      </header>

      <section className="tarjeta tabla-contenedor" style={{ marginBottom: 20 }}>
        <div className="panel-titulo" style={{ padding: '18px 20px 0' }}>
          <div><h3>Tus materias inscritas</h3><p className="texto-suave">Puedes retirarlas sin costo mientras dure la inscripción</p></div>
          <a className="btn-enlace" href={`#/horario?periodoId=${p.id}`}>Ver como horario</a>
        </div>
        {inscritas.length === 0 ? <p className="texto-suave" style={{ padding: 20 }}>Todavía no has inscrito materias en este período.</p> : (
          <table className="tabla">
            <thead><tr><th>Materia</th><th>Horario</th><th>Aula</th><th className="num">Créditos</th><th /></tr></thead>
            <tbody>
              {inscritas.map((i) => (
                <tr key={i.id}>
                  <td><strong>{i.materiaCodigo}</strong> {i.materiaNombre}<br /><small className="texto-suave">Sección {i.numero} · {i.docenteNombre ?? 'Docente por asignar'}</small></td>
                  <td>{diasTexto(i.dias)}<br /><small className="texto-suave">{horario(i.horaInicio, i.horaFin)}</small></td>
                  <td>{i.aulaNombre ?? 'Virtual'}<br /><small className="texto-suave">{i.recintoNombre}</small></td>
                  <td className="num">{i.creditos}</td>
                  <td className="acciones"><button className="btn btn-secundario btn-chico" onClick={() => setPorRetirar(i)}><Icon name="minusCircle" size={14} /> Retirar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="barra-filtros">
        <Buscador valor={buscar} onCambio={setBuscar} placeholder="Buscar materia o docente…" />
        <label className="interruptor">
          <input type="checkbox" checked={soloDisponibles} onChange={(e) => setSoloDisponibles(e.target.checked)} />
          <span className="interruptor-pista" aria-hidden="true" />
          <span>Solo las que puedo inscribir</span>
        </label>
      </div>

      {grupos.length === 0 && <Vacio icono="book">No hay secciones que coincidan.</Vacio>}
      {grupos.map(([cuatrimestre, secciones]) => (
        <div key={cuatrimestre} className="oferta-grupo">
          <h3>Cuatrimestre {cuatrimestre} del pensum</h3>
          <div className="tarjeta">
            {secciones.map((s) => {
              const bloqueo = s.prerrequisitosPendientes ? `Te falta aprobar: ${s.prerrequisitosPendientes}`
                : s.otraSeccion ? 'Ya inscribiste otra sección de esta materia'
                  : s.disponibles <= 0 && !s.inscrito ? 'Sin cupo disponible' : null
              return (
                <div key={s.seccionId} className={`oferta-item ${bloqueo ? 'bloqueada' : ''}`}>
                  <div>
                    <div className="oferta-nombre">{s.materiaCodigo} · {s.materiaNombre} <span className="chip">Sección {s.numero}</span></div>
                    <div className="oferta-detalle">
                      <span><Icon name="calendar" size={13} /> {diasTexto(s.dias)} {horario(s.horaInicio, s.horaFin)}</span>
                      <span><Icon name="mapPin" size={13} /> {s.aulaNombre ?? MODALIDADES[s.modalidad]}{s.recintoNombre && ` · ${s.recintoNombre}`}</span>
                      <span><Icon name="briefcase" size={13} /> {s.docenteNombre ?? 'Por asignar'}</span>
                      <span><Icon name="book" size={13} /> {s.creditos} créditos</span>
                      <span><Icon name="users" size={13} /> {s.disponibles} de {s.cupo} cupos</span>
                    </div>
                    {bloqueo && <div className="aviso-requisito"><Icon name="lock" size={13} /> {bloqueo}</div>}
                  </div>
                  {s.inscrito
                    ? <span className="badge estado-aprobada">Inscrita</span>
                    : (
                      <button className="btn btn-primario btn-chico" disabled={Boolean(bloqueo) || trabajando === s.seccionId} onClick={() => inscribir(s)}>
                        <Icon name="plus" size={14} /> {trabajando === s.seccionId ? 'Inscribiendo…' : 'Inscribir'}
                      </button>
                    )}
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {porRetirar && (
        <Modal titulo="Retirar materia" onClose={() => setPorRetirar(null)}>
          <p className="confirmar">¿Retirar <strong>{porRetirar.materiaCodigo} {porRetirar.materiaNombre}</strong>? Durante la inscripción se elimina sin dejar registro.</p>
          <BotonesConfirmar onCancelar={() => setPorRetirar(null)} onConfirmar={retirar} texto="Retirar" icono="minusCircle" />
        </Modal>
      )}
    </>
  )
}
