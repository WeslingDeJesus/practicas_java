import { useEffect, useRef, useState } from 'react'
import { asistenteService, leerError } from '../api/servicio'
import Icon from '../components/Icon'
import Markdown from '../components/Markdown'
import { haceCuanto, iniciales } from '../utils/formato'
import { useDatos, useSesion } from '../utils/hooks'

/** Nombre legible de las consultas que hizo el asistente para responder. */
const HERRAMIENTAS = {
  buscar_informacion_institucional: 'Base de conocimiento',
  listar_tramites: 'Trámites',
  consultar_anuncios: 'Anuncios',
  consultar_calendario: 'Calendario',
  consultar_periodos: 'Períodos',
  consultar_carreras: 'Carreras y pensum',
  consultar_recintos: 'Recintos',
  buscar_aulas: 'Aulas',
  consultar_mi_situacion_academica: 'Tu situación académica',
  consultar_mis_calificaciones: 'Tus calificaciones',
  consultar_mi_horario: 'Tu horario',
  consultar_oferta_inscripcion: 'Oferta de inscripción',
  consultar_mi_perfil: 'Tu ficha',
  consultar_mis_secciones: 'Tus secciones',
  consultar_mi_resumen_docente: 'Tu resumen docente',
  consultar_resumen_institucional: 'Indicadores institucionales',
}

export default function AsistentePage({ notificar }) {
  const { usuario } = useSesion()
  const { datos: estado } = useDatos(() => asistenteService.estado(), [])
  const { datos: conversaciones, recargar: recargarLista } = useDatos(() => asistenteService.conversaciones(), [])
  const [conversacionId, setConversacionId] = useState(null)
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const finRef = useRef(null)
  const contador = useRef(0)
  const entradaRef = useRef(null)

  useEffect(() => { finRef.current?.scrollIntoView({ block: 'end' }) }, [mensajes, enviando])

  const abrir = async (id) => {
    try {
      const c = await asistenteService.conversacion(id)
      setConversacionId(id)
      setMensajes(c.mensajes)
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const nueva = () => {
    setConversacionId(null)
    setMensajes([])
    entradaRef.current?.focus()
  }

  const enviar = async (pregunta) => {
    const contenido = (pregunta ?? texto).trim()
    if (!contenido || enviando) return
    setTexto('')
    setEnviando(true)
    contador.current += 1
    const temporal = { id: `t${contador.current}`, rol: 'USUARIO', contenido }
    setMensajes((m) => [...m, temporal])
    try {
      const r = await asistenteService.preguntar(contenido, conversacionId)
      setMensajes((m) => [...m.filter((x) => x.id !== temporal.id), r.pregunta, r.respuesta])
      if (!conversacionId) {
        setConversacionId(r.conversacion.id)
        recargarLista()
      }
    } catch (err) {
      setMensajes((m) => m.filter((x) => x.id !== temporal.id))
      setTexto(contenido)
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setEnviando(false)
      entradaRef.current?.focus()
    }
  }

  const eliminar = async (id) => {
    try {
      await asistenteService.eliminar(id)
      if (id === conversacionId) nueva()
      recargarLista()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const valorar = async (m, util) => {
    try {
      await asistenteService.valorar(m.id, util)
      setMensajes((lista) => lista.map((x) => (x.id === m.id ? { ...x, util } : x)))
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const alTeclear = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      enviar()
    }
  }

  return (
    <div className="chat-layout">
      <aside className="tarjeta chat-historial">
        <button className="btn btn-primario btn-bloque" onClick={nueva}><Icon name="plus" size={16} /> Nueva conversación</button>
        <p className="form-seccion">Historial</p>
        <ul>
          {conversaciones?.length === 0 && <li className="texto-suave texto-chico">Aún no tienes conversaciones.</li>}
          {conversaciones?.map((c) => (
            <li key={c.id} className={c.id === conversacionId ? 'activa' : ''}>
              <button onClick={() => abrir(c.id)} title={c.titulo}>{c.titulo}</button>
              <button className="btn-icono peligro" onClick={() => eliminar(c.id)} aria-label={`Eliminar ${c.titulo}`}>
                <Icon name="trash" size={15} />
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="tarjeta chat-principal">
        <header className="chat-cabecera">
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Asistente virtual</h2>
            <p className="texto-suave texto-chico">{estado?.institucion} · responde con información oficial y tus datos académicos</p>
          </div>
          {estado && (
            <span className={`chat-modo ${estado.iaDisponible ? 'ia' : 'basico'}`}
              title={estado.iaDisponible ? `Modelo ${estado.modelo}` : 'Sin API key de Anthropic: responde con búsqueda en la base de conocimiento'}>
              <Icon name={estado.iaDisponible ? 'sparkles' : 'search'} size={14} />
              {estado.iaDisponible ? `IA activa (${estado.modelo?.startsWith('claude') ? 'Claude' : estado.modelo})` : 'Modo básico'}
            </span>
          )}
        </header>

        <div className="chat-mensajes" aria-live="polite">
          {mensajes.length === 0 && (
            <div className="chat-bienvenida">
              <span className="estado-icono"><Icon name="bot" size={28} /></span>
              <h2>¿En qué te puedo ayudar, {usuario.nombre.split(' ')[0]}?</h2>
              <p className="texto-suave">Pregunta sobre trámites, inscripción, calificaciones, horarios, calendario, anuncios, pagos o la ubicación de recintos y aulas.</p>
              <div className="sugerencias">
                {estado?.sugerencias?.map((s) => <button key={s} onClick={() => enviar(s)}>{s}</button>)}
              </div>
            </div>
          )}
          {mensajes.map((m) => (
            <div key={m.id} className={`mensaje ${m.rol === 'USUARIO' ? 'usuario' : 'asistente'}`}>
              <span className="mensaje-avatar">{m.rol === 'USUARIO' ? iniciales(usuario.nombre) : <Icon name="sparkles" size={16} />}</span>
              <div style={{ minWidth: 0 }}>
                <div className="mensaje-burbuja">
                  {m.rol === 'USUARIO' ? m.contenido : <Markdown texto={m.contenido} />}
                </div>
                {m.rol === 'ASISTENTE' && (
                  <div className="mensaje-meta">
                    {m.modo === 'BASICO' && <span className="chip">Modo básico</span>}
                    {m.herramientas?.split(',').filter(Boolean).map((h) => (
                      <span key={h} className="chip" title="Consulta realizada"><Icon name="search" size={11} /> {HERRAMIENTAS[h] ?? h}</span>
                    ))}
                    {m.creadoEn && <span>{haceCuanto(m.creadoEn)}</span>}
                    {typeof m.id === 'number' && (
                      <>
                        <button className={`btn-icono ${m.util === true || m.util === 1 ? 'marcado' : ''}`} onClick={() => valorar(m, true)} aria-label="Respuesta útil"><Icon name="thumbsUp" size={14} /></button>
                        <button className={`btn-icono ${m.util === false || m.util === 0 ? 'marcado' : ''}`} onClick={() => valorar(m, false)} aria-label="Respuesta no útil"><Icon name="thumbsDown" size={14} /></button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {enviando && (
            <div className="mensaje asistente">
              <span className="mensaje-avatar"><Icon name="sparkles" size={16} /></span>
              <div className="mensaje-burbuja escribiendo" aria-label="El asistente está respondiendo"><span /><span /><span /></div>
            </div>
          )}
          <div ref={finRef} />
        </div>

        <form className="chat-entrada" onSubmit={(e) => { e.preventDefault(); enviar() }}>
          <textarea ref={entradaRef} rows={1} value={texto} maxLength={2000} placeholder="Escribe tu pregunta… (Enter para enviar, Mayús+Enter para salto de línea)"
            onChange={(e) => setTexto(e.target.value)} onKeyDown={alTeclear} aria-label="Pregunta" autoFocus />
          <button type="submit" className="btn btn-primario" disabled={enviando || !texto.trim()} aria-label="Enviar">
            <Icon name="send" size={16} />
          </button>
        </form>
      </section>
    </div>
  )
}
