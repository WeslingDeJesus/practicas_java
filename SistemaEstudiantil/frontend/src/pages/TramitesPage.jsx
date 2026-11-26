import { useMemo, useState } from 'react'
import { faqService, leerError, tramiteService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { CATEGORIAS_TRAMITE, dinero, MODALIDADES_TRAMITE } from '../utils/formato'
import { limpiarNulos, numeroONulo, ROL, useDatos, useFormulario, useSesion } from '../utils/hooks'

const lineas = (texto) => (texto ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
const normalizar = (t) => (t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function TramiteForm({ tramite, onGuardado, onCancelar }) {
  const editando = Boolean(tramite?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { codigo: '', nombre: '', categoria: 'REGISTRO', descripcion: '', requisitos: '', pasos: '', costo: 0, duracion: '', departamento: '', modalidad: 'MIXTA', activo: true, ...limpiarNulos(tramite) },
    (f) => {
      const cuerpo = { ...f, costo: numeroONulo(f.costo) }
      return editando ? tramiteService.actualizar(tramite.id, cuerpo) : tramiteService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila fila-3">
        <Campo label="Código *" error={errores.codigo}>{input('codigo', { maxLength: 12, autoFocus: true, placeholder: 'REG-007' })}</Campo>
        <Campo label="Categoría *" error={errores.categoria}>
          <select name="categoria" value={form.categoria} onChange={cambiar}>{Object.entries(CATEGORIAS_TRAMITE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </Campo>
        <Campo label="Modalidad" error={errores.modalidad}>
          <select name="modalidad" value={form.modalidad} onChange={cambiar}>{Object.entries(MODALIDADES_TRAMITE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </Campo>
      </div>
      <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 150 })}</Campo>
      <Campo label="Descripción *" error={errores.descripcion}><textarea name="descripcion" rows={3} value={form.descripcion} onChange={cambiar} /></Campo>
      <div className="fila">
        <Campo label="Requisitos (uno por línea)" error={errores.requisitos}><textarea name="requisitos" rows={5} value={form.requisitos} onChange={cambiar} /></Campo>
        <Campo label="Pasos (uno por línea)" error={errores.pasos}><textarea name="pasos" rows={5} value={form.pasos} onChange={cambiar} /></Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Costo (RD$)" error={errores.costo}>{input('costo', { type: 'number', min: 0, step: '0.01' })}</Campo>
        <Campo label="Duración" error={errores.duracion}>{input('duracion', { maxLength: 80, placeholder: '3 días hábiles' })}</Campo>
        <Campo label="Departamento" error={errores.departamento}>{input('departamento', { maxLength: 120 })}</Campo>
      </div>
      <label className="interruptor"><input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Visible para estudiantes</strong></span></label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear trámite'}</button>
      </footer>
    </form>
  )
}

function PreguntaForm({ pregunta, onGuardado, onCancelar }) {
  const editando = Boolean(pregunta?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { categoria: '', pregunta: '', respuesta: '', orden: 0, activa: true, ...limpiarNulos(pregunta) },
    (f) => {
      const cuerpo = { ...f, orden: numeroONulo(f.orden) }
      return editando ? faqService.actualizar(pregunta.id, cuerpo) : faqService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila" style={{ gridTemplateColumns: '1fr 120px' }}>
        <Campo label="Categoría *" error={errores.categoria}><input name="categoria" value={form.categoria} onChange={cambiar} maxLength={60} placeholder="Inscripción" autoFocus /></Campo>
        <Campo label="Orden" error={errores.orden}><input type="number" name="orden" value={form.orden} onChange={cambiar} /></Campo>
      </div>
      <Campo label="Pregunta *" error={errores.pregunta}><input name="pregunta" value={form.pregunta} onChange={cambiar} maxLength={300} /></Campo>
      <Campo label="Respuesta *" error={errores.respuesta}><textarea name="respuesta" rows={5} value={form.respuesta} onChange={cambiar} /></Campo>
      <label className="interruptor"><input type="checkbox" name="activa" checked={form.activa} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Visible</strong></span></label>
      <p className="texto-suave texto-chico">El asistente IA usa estas respuestas para contestar a los estudiantes.</p>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear pregunta'}</button>
      </footer>
    </form>
  )
}

export default function TramitesPage({ notificar }) {
  const { es } = useSesion()
  const admin = es(ROL.ADMIN)
  const [pestana, setPestana] = useState('tramites')
  const [buscar, setBuscar] = useState('')
  const [categoria, setCategoria] = useState('')
  const { datos: tramites, error, recargar } = useDatos(() => tramiteService.listar(), [])
  const { datos: preguntas, error: errorFaq, recargar: recargarFaq } = useDatos(() => faqService.listar(), [])
  const [modal, setModal] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)
  const q = normalizar(buscar)

  const tramitesFiltrados = useMemo(() => tramites?.filter((t) => (!categoria || t.categoria === categoria)
    && (!q || normalizar(`${t.codigo} ${t.nombre} ${t.descripcion} ${t.requisitos} ${t.pasos}`).includes(q))), [tramites, categoria, q])
  const faqPorCategoria = useMemo(() => {
    const grupos = new Map()
    preguntas?.filter((p) => !q || normalizar(`${p.pregunta} ${p.respuesta}`).includes(q)).forEach((p) => {
      if (!grupos.has(p.categoria)) grupos.set(p.categoria, [])
      grupos.get(p.categoria).push(p)
    })
    return [...grupos.entries()]
  }, [preguntas, q])

  const eliminar = async () => {
    const { tipo, datos } = porEliminar
    setPorEliminar(null)
    try {
      if (tipo === 'tramite') { await tramiteService.eliminar(datos.id); recargar() } else { await faqService.eliminar(datos.id); recargarFaq() }
      notificar('Eliminado')
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  return (
    <>
      <header className="cabecera">
        <div><h1>Trámites y preguntas</h1><p className="texto-suave">Procesos institucionales con requisitos, pasos y costos, y respuestas a las dudas más comunes</p></div>
        <div className="cabecera-acciones">
          <a className="btn btn-secundario" href="#/asistente"><Icon name="sparkles" size={16} /> Preguntar al asistente</a>
          {admin && <button className="btn btn-primario" onClick={() => setModal({ tipo: pestana === 'tramites' ? 'tramite' : 'pregunta', datos: {} })}><Icon name="plus" size={17} /> {pestana === 'tramites' ? 'Nuevo trámite' : 'Nueva pregunta'}</button>}
        </div>
      </header>
      <div className="segmentado" role="tablist">
        <button className={pestana === 'tramites' ? 'activo' : ''} onClick={() => setPestana('tramites')}>Trámites {tramites && <span className="contador">{tramites.length}</span>}</button>
        <button className={pestana === 'faq' ? 'activo' : ''} onClick={() => setPestana('faq')}>Preguntas frecuentes {preguntas && <span className="contador">{preguntas.length}</span>}</button>
      </div>
      <div className="barra-filtros">
        <Buscador valor={buscar} onCambio={setBuscar} placeholder={pestana === 'tramites' ? 'Buscar trámite: certificación, beca, retiro…' : 'Buscar en las preguntas…'} />
        {pestana === 'tramites' && (
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoría">
            <option value="">Todas las categorías</option>{Object.entries(CATEGORIAS_TRAMITE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
      </div>

      {pestana === 'tramites' && (
        <>
          {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
          {!tramites && !error && <Cargando />}
          {tramitesFiltrados?.length === 0 && <Vacio icono="help">No hay trámites que coincidan.</Vacio>}
          <div className="form">
            {tramitesFiltrados?.map((t) => (
              <details key={t.id} className={`tarjeta tramite ${t.activo ? '' : 'fila-inactiva'}`}>
                <summary>
                  <div><strong>{t.nombre}</strong><br /><small className="texto-suave">{t.codigo} · {CATEGORIAS_TRAMITE[t.categoria]} · {t.departamento}</small></div>
                  <span className="chip">{Number(t.costo) > 0 ? dinero(t.costo) : 'Gratis'}</span>
                </summary>
                <div className="tramite-cuerpo">
                  <p>{t.descripcion}</p>
                  <div className="grid-2">
                    {lineas(t.requisitos).length > 0 && <div><strong>Requisitos</strong><ul>{lineas(t.requisitos).map((l) => <li key={l}>{l}</li>)}</ul></div>}
                    {lineas(t.pasos).length > 0 && <div><strong>Pasos</strong><ol>{lineas(t.pasos).map((l) => <li key={l}>{l}</li>)}</ol></div>}
                  </div>
                  <div className="tramite-datos">
                    <span>Costo: <strong>{Number(t.costo) > 0 ? dinero(t.costo) : 'Gratis'}</strong></span>
                    <span>Duración: <strong>{t.duracion ?? 'Variable'}</strong></span>
                    <span>Dónde: <strong>{t.departamento ?? 'Registro'}</strong></span>
                    <span>Modalidad: <strong>{MODALIDADES_TRAMITE[t.modalidad]}</strong></span>
                  </div>
                  {admin && (
                    <div className="cabecera-acciones">
                      <button className="btn btn-secundario btn-chico" onClick={() => setModal({ tipo: 'tramite', datos: t })}><Icon name="edit" size={14} /> Editar</button>
                      <button className="btn btn-secundario btn-chico texto-peligro" onClick={() => setPorEliminar({ tipo: 'tramite', datos: t })}><Icon name="trash" size={14} /> Eliminar</button>
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        </>
      )}

      {pestana === 'faq' && (
        <>
          {errorFaq && <ErrorCarga mensaje={errorFaq} onReintentar={recargarFaq} />}
          {!preguntas && !errorFaq && <Cargando />}
          {faqPorCategoria.length === 0 && preguntas && <Vacio icono="help">No hay preguntas que coincidan.</Vacio>}
          {faqPorCategoria.map(([cat, lista]) => (
            <section key={cat} className="tarjeta panel" style={{ marginBottom: 16 }}>
              <h3>{cat}</h3>
              {lista.map((p) => (
                <details key={p.id} className="faq-item">
                  <summary>{p.pregunta}{!p.activa && <span className="badge estado-anulada" style={{ marginLeft: 8 }}>Oculta</span>}</summary>
                  <p>{p.respuesta}</p>
                  {admin && (
                    <p className="cabecera-acciones">
                      <button className="btn-enlace" onClick={() => setModal({ tipo: 'pregunta', datos: p })}>Editar</button>
                      <button className="btn-enlace texto-peligro" onClick={() => setPorEliminar({ tipo: 'pregunta', datos: p })}>Eliminar</button>
                    </p>
                  )}
                </details>
              ))}
            </section>
          ))}
        </>
      )}

      {modal?.tipo === 'tramite' && (
        <Modal titulo={modal.datos.id ? 'Editar trámite' : 'Nuevo trámite'} ancho="grande" onClose={() => setModal(null)}>
          <TramiteForm tramite={modal.datos} onCancelar={() => setModal(null)}
            onGuardado={(_, edit) => { setModal(null); notificar(edit ? 'Trámite actualizado' : 'Trámite creado'); recargar() }} />
        </Modal>
      )}
      {modal?.tipo === 'pregunta' && (
        <Modal titulo={modal.datos.id ? 'Editar pregunta' : 'Nueva pregunta'} onClose={() => setModal(null)}>
          <PreguntaForm pregunta={modal.datos} onCancelar={() => setModal(null)}
            onGuardado={(_, edit) => { setModal(null); notificar(edit ? 'Pregunta actualizada' : 'Pregunta creada'); recargarFaq() }} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Confirmar eliminación" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.datos.nombre ?? porEliminar.datos.pregunta}</strong>?</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
