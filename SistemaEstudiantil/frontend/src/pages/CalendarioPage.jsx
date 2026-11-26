import { useMemo, useState } from 'react'
import { eventoService, leerError, recintoService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { fechaISO, formatoFecha, TIPOS_EVENTO } from '../utils/formato'
import { limpiarNulos, numeroONulo, ROL, textoONulo, useDatos, useFormulario, useSesion } from '../utils/hooks'

function EventoForm({ evento, onGuardado, onCancelar }) {
  const editando = Boolean(evento?.id)
  const { datos: recintos } = useDatos(() => recintoService.listar({ activos: true }), [])
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { titulo: '', descripcion: '', tipo: 'ACTIVIDAD', fechaInicio: fechaISO(), fechaFin: '', periodoCodigo: '', recintoId: '', ...limpiarNulos(evento) },
    (f) => {
      const cuerpo = { ...f, fechaFin: textoONulo(f.fechaFin === f.fechaInicio ? '' : f.fechaFin), recintoId: numeroONulo(f.recintoId) }
      return editando ? eventoService.actualizar(evento.id, cuerpo) : eventoService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <Campo label="Título *" error={errores.titulo}><input name="titulo" value={form.titulo} onChange={cambiar} maxLength={160} autoFocus /></Campo>
      <div className="fila fila-3">
        <Campo label="Tipo *" error={errores.tipo}>
          <select name="tipo" value={form.tipo} onChange={cambiar}>{Object.entries(TIPOS_EVENTO).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}</select>
        </Campo>
        <Campo label="Desde *" error={errores.fechaInicio}><input type="date" name="fechaInicio" value={form.fechaInicio} onChange={cambiar} /></Campo>
        <Campo label="Hasta" error={errores.fechaFin}><input type="date" name="fechaFin" value={form.fechaFin} onChange={cambiar} /></Campo>
      </div>
      <div className="fila">
        <Campo label="Período" error={errores.periodoCodigo}><input name="periodoCodigo" value={form.periodoCodigo} onChange={cambiar} maxLength={10} placeholder="2027-1" /></Campo>
        <Campo label="Recinto" error={errores.recintoId}>
          <select name="recintoId" value={form.recintoId} onChange={cambiar}>
            <option value="">Todos los recintos</option>{recintos?.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <Campo label="Descripción" error={errores.descripcion}><textarea name="descripcion" rows={3} value={form.descripcion} onChange={cambiar} /></Campo>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear evento'}</button>
      </footer>
    </form>
  )
}

export default function CalendarioPage({ notificar }) {
  const { es } = useSesion()
  const admin = es(ROL.ADMIN)
  const [tipo, setTipo] = useState('')
  const [pasados, setPasados] = useState(false)
  const hoy = fechaISO()
  const desde = pasados ? `${new Date().getFullYear() - 1}-01-01` : hoy
  const { datos: eventos, error, recargar } = useDatos(() => eventoService.listar({ desde, tipo }), [desde, tipo])
  const [editando, setEditando] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)

  const porMes = useMemo(() => {
    const grupos = new Map()
    eventos?.forEach((e) => {
      const clave = e.fechaInicio.slice(0, 7)
      if (!grupos.has(clave)) grupos.set(clave, [])
      grupos.get(clave).push(e)
    })
    return [...grupos.entries()]
  }, [eventos])

  const eliminar = async () => {
    try {
      await eventoService.eliminar(porEliminar.id)
      notificar('Evento eliminado')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorEliminar(null)
    }
  }

  return (
    <>
      <header className="cabecera">
        <div><h1>Calendario académico</h1><p className="texto-suave">Inscripciones, clases, exámenes, retiros, pagos, feriados y graduación</p></div>
        {admin && <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="plus" size={17} /> Nuevo evento</button>}
      </header>
      <div className="barra-filtros">
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo de evento">
          <option value="">Todos los tipos</option>
          {Object.entries(TIPOS_EVENTO).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
        </select>
        <label className="interruptor">
          <input type="checkbox" checked={pasados} onChange={(e) => setPasados(e.target.checked)} />
          <span className="interruptor-pista" aria-hidden="true" /><span>Incluir fechas pasadas</span>
        </label>
      </div>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!eventos && !error && <Cargando />}
      {eventos?.length === 0 && <Vacio icono="calendar">No hay eventos para mostrar.</Vacio>}
      {porMes.map(([mes, lista]) => (
        <div key={mes}>
          <p className="mes-titulo">{new Date(`${mes}-01T00:00:00`).toLocaleDateString('es-DO', { month: 'long', year: 'numeric' })}</p>
          <ul className="linea-eventos">
            {lista.map((e) => {
              const f = new Date(`${e.fechaInicio}T00:00:00`)
              const t = TIPOS_EVENTO[e.tipo]
              return (
                <li key={e.id} className={`evento-item ${e.fechaFin < hoy ? 'pasado' : ''}`} style={{ '--color-evento': t?.color }}>
                  <div className="evento-fecha"><strong>{f.getDate()}</strong><span>{f.toLocaleDateString('es-DO', { weekday: 'short' })}</span></div>
                  <div>
                    <strong>{e.titulo}</strong>
                    <p className="texto-suave texto-chico">
                      {e.fechaFin !== e.fechaInicio ? `Del ${formatoFecha(e.fechaInicio)} al ${formatoFecha(e.fechaFin)} · ` : ''}
                      {e.descripcion}{e.recintoNombre && ` · ${e.recintoNombre}`}
                    </p>
                  </div>
                  <div className="cabecera-acciones">
                    <span className="chip" style={{ color: t?.color, borderColor: t?.color }}>{t?.etiqueta}</span>
                    {admin && <>
                      <button className="btn-icono" onClick={() => setEditando(e)} aria-label={`Editar ${e.titulo}`}><Icon name="edit" size={15} /></button>
                      <button className="btn-icono peligro" onClick={() => setPorEliminar(e)} aria-label={`Eliminar ${e.titulo}`}><Icon name="trash" size={15} /></button>
                    </>}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {editando && (
        <Modal titulo={editando.id ? 'Editar evento' : 'Nuevo evento'} onClose={() => setEditando(null)}>
          <EventoForm evento={editando} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Evento actualizado' : 'Evento creado'); recargar() }} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar evento" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.titulo}</strong>?</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
