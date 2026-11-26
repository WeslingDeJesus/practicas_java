import { useState } from 'react'
import { calificacionService, leerError, seccionService } from '../api/servicio'
import { diasTexto, horario, numero } from '../utils/formato'
import { useDatos } from '../utils/hooks'
import { Alerta, Cargando, ErrorCarga } from './Campo'
import Icon from './Icon'
import { Literal } from './Insignias'

const COMPONENTES = [
  { campo: 'primerParcial', etiqueta: '1er parcial', max: 25 },
  { campo: 'segundoParcial', etiqueta: '2do parcial', max: 25 },
  { campo: 'practicas', etiqueta: 'Prácticas', max: 20 },
  { campo: 'examenFinal', etiqueta: 'Final', max: 30 },
]

const aTexto = (v) => (v == null ? '' : String(Number(v)))
const literalDe = (n) => (n >= 90 ? 'A' : n >= 80 ? 'B' : n >= 70 ? 'C' : n >= 60 ? 'D' : 'F')

/** Lista de clase con registro de calificaciones (docente de la sección o administración). */
export default function ListaClase({ seccion, notificar }) {
  const { datos: filas, error, recargar } = useDatos(() => seccionService.estudiantes(seccion.id), [seccion.id])
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!filas) return <Cargando />
  // La clave reinicia el formulario cuando llegan datos nuevos del servidor
  return <TablaNotas key={JSON.stringify(filas)} filas={filas} seccion={seccion} notificar={notificar} recargar={recargar} />
}

function TablaNotas({ filas, seccion, notificar, recargar }) {
  const [notas, setNotas] = useState(() => Object.fromEntries(filas.map((f) => [f.inscripcionId,
    Object.fromEntries(COMPONENTES.map((c) => [c.campo, aTexto(f[c.campo])]))])))
  const [cambiadas, setCambiadas] = useState(new Set())
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const editable = seccion.periodoEstado !== 'CERRADO'

  const cambiar = (id, campo, valor) => {
    setNotas((n) => ({ ...n, [id]: { ...n[id], [campo]: valor } }))
    setCambiadas((s) => new Set(s).add(id))
    setErrores((e) => ({ ...e, [id]: undefined }))
  }

  const fueraDeRango = (c, v) => v !== '' && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > c.max)

  const guardar = async () => {
    setGuardando(true)
    const nuevosErrores = {}
    let guardadas = 0
    for (const id of cambiadas) {
      const n = notas[id]
      if (COMPONENTES.some((c) => fueraDeRango(c, n[c.campo]))) {
        nuevosErrores[id] = 'Hay valores fuera de rango'
        continue
      }
      try {
        await calificacionService.registrar(id, Object.fromEntries(COMPONENTES.map((c) => [c.campo, n[c.campo] === '' ? null : Number(n[c.campo])])))
        guardadas++
      } catch (err) {
        nuevosErrores[id] = leerError(err).mensaje
      }
    }
    setErrores(nuevosErrores)
    setGuardando(false)
    if (guardadas) notificar(`${guardadas} calificación(es) guardada(s)`)
    if (Object.keys(nuevosErrores).length) notificar('Algunas calificaciones no se guardaron', 'error')
    else recargar()
  }

  const publicar = async () => {
    try {
      const r = await seccionService.publicar(seccion.id)
      notificar(`${r.publicadas} calificación(es) publicada(s): los estudiantes ya pueden verlas`)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const sinPublicar = filas.filter((f) => !f.publicada && COMPONENTES.some((c) => f[c.campo] != null)).length

  return (
    <div className="form">
      <p className="texto-suave">
        {diasTexto(seccion.dias)} · {horario(seccion.horaInicio, seccion.horaFin)} · {seccion.aulaNombre ?? 'Virtual'} · {filas.filter((f) => f.estado === 'INSCRITA').length} estudiantes
        {!editable && ' · Período cerrado: solo lectura'}
      </p>
      {Object.values(errores).some(Boolean) && <Alerta>Revisa las filas marcadas: {Object.values(errores).filter(Boolean)[0]}</Alerta>}
      <div className="tabla-contenedor" style={{ border: '1px solid var(--borde)', borderRadius: 12, overflowX: 'auto' }}>
        <table className="tabla tabla-compacta">
          <thead>
            <tr>
              <th>Estudiante</th>
              {COMPONENTES.map((c) => <th key={c.campo} className="num">{c.etiqueta}<br /><small>/{c.max}</small></th>)}
              <th className="num">Total</th><th className="num">Lit.</th><th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const n = notas[f.inscripcionId] ?? {}
              const completos = COMPONENTES.every((c) => n[c.campo] !== '' && n[c.campo] != null)
              const total = completos ? COMPONENTES.reduce((s, c) => s + Number(n[c.campo]), 0) : null
              const retirada = f.estado === 'RETIRADA'
              return (
                <tr key={f.inscripcionId} className={retirada ? 'fila-inactiva' : ''}>
                  <td>
                    <strong>{f.estudiante}</strong><br />
                    <small className="texto-suave">{f.matricula}</small>
                    {errores[f.inscripcionId] && <small className="texto-peligro" style={{ display: 'block' }}>{errores[f.inscripcionId]}</small>}
                  </td>
                  {COMPONENTES.map((c) => (
                    <td key={c.campo} className="num">
                      {editable && !retirada
                        ? <input className={`nota ${fueraDeRango(c, n[c.campo] ?? '') ? 'con-error' : ''}`} inputMode="decimal" value={n[c.campo] ?? ''}
                            onChange={(e) => cambiar(f.inscripcionId, c.campo, e.target.value)} aria-label={`${c.etiqueta} de ${f.estudiante}`} />
                        : numero(f[c.campo])}
                    </td>
                  ))}
                  <td className="num"><strong>{retirada ? 'R' : total != null ? numero(total) : '—'}</strong></td>
                  <td className="num"><Literal valor={retirada ? 'R' : total != null ? literalDe(total) : null} /></td>
                  <td>{retirada ? <span className="badge estado-anulada">Retirada</span>
                    : f.publicada ? <span className="badge estado-aprobada">Publicada</span>
                      : <span className="badge estado-pendiente">Sin publicar</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {editable && (
        <footer className="form-acciones">
          <button className="btn btn-secundario" onClick={publicar} disabled={cambiadas.size > 0 || sinPublicar === 0}
            title={cambiadas.size > 0 ? 'Guarda primero los cambios' : ''}>
            <Icon name="megaphone" size={16} /> Publicar {sinPublicar > 0 ? `(${sinPublicar})` : ''}
          </button>
          <button className="btn btn-primario" onClick={guardar} disabled={guardando || cambiadas.size === 0}>
            <Icon name="check" size={16} /> {guardando ? 'Guardando…' : `Guardar cambios${cambiadas.size ? ` (${cambiadas.size})` : ''}`}
          </button>
        </footer>
      )}
    </div>
  )
}
