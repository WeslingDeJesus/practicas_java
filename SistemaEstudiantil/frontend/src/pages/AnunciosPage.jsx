import { useState } from 'react'
import { anuncioService, leerError, recintoService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { AUDIENCIAS, CATEGORIAS_ANUNCIO, fechaISO, formatoFecha, haceCuanto } from '../utils/formato'
import { limpiarNulos, numeroONulo, ROL, textoONulo, useDatos, useFormulario, useSesion } from '../utils/hooks'

const claseCategoria = (c) => ({ URGENTE: 'cat-urgente', FINANCIERO: 'cat-financiero', ACADEMICO: 'cat-academico', EVENTO: 'cat-evento' })[c] ?? ''

function AnuncioForm({ anuncio, onGuardado, onCancelar }) {
  const editando = Boolean(anuncio?.id)
  const { datos: recintos } = useDatos(() => recintoService.listar({ activos: true }), [])
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { titulo: '', contenido: '', categoria: 'GENERAL', audiencia: 'TODOS', recintoId: '', fijado: false, publicadoDesde: fechaISO(), publicadoHasta: '', ...limpiarNulos(anuncio) },
    (f) => {
      const cuerpo = { ...f, recintoId: numeroONulo(f.recintoId), publicadoHasta: textoONulo(f.publicadoHasta), publicadoDesde: textoONulo(f.publicadoDesde) }
      return editando ? anuncioService.actualizar(anuncio.id, cuerpo) : anuncioService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <Campo label="Título *" error={errores.titulo}><input name="titulo" value={form.titulo} onChange={cambiar} maxLength={160} autoFocus /></Campo>
      <Campo label="Contenido *" error={errores.contenido}><textarea name="contenido" rows={5} value={form.contenido} onChange={cambiar} /></Campo>
      <div className="fila fila-3">
        <Campo label="Categoría" error={errores.categoria}>
          <select name="categoria" value={form.categoria} onChange={cambiar}>{Object.entries(CATEGORIAS_ANUNCIO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </Campo>
        <Campo label="Dirigido a" error={errores.audiencia}>
          <select name="audiencia" value={form.audiencia} onChange={cambiar}>{Object.entries(AUDIENCIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </Campo>
        <Campo label="Recinto" error={errores.recintoId}>
          <select name="recintoId" value={form.recintoId} onChange={cambiar}>
            <option value="">Todos</option>{recintos?.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <div className="fila">
        <Campo label="Publicar desde" error={errores.publicadoDesde}><input type="date" name="publicadoDesde" value={form.publicadoDesde} onChange={cambiar} /></Campo>
        <Campo label="Hasta (vacío = sin vencimiento)" error={errores.publicadoHasta}><input type="date" name="publicadoHasta" value={form.publicadoHasta} onChange={cambiar} /></Campo>
      </div>
      <label className="interruptor"><input type="checkbox" name="fijado" checked={form.fijado} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Fijar arriba</strong></span></label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Publicar anuncio'}</button>
      </footer>
    </form>
  )
}

export default function AnunciosPage({ notificar }) {
  const { es } = useSesion()
  const admin = es(ROL.ADMIN)
  const [todos, setTodos] = useState(false)
  const [categoria, setCategoria] = useState('')
  const { datos: anuncios, error, recargar } = useDatos(() => anuncioService.listar({ todos, categoria }), [todos, categoria])
  const [editando, setEditando] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)
  const visibles = anuncios?.filter((a) => !categoria || a.categoria === categoria)

  const eliminar = async () => {
    try {
      await anuncioService.eliminar(porEliminar.id)
      notificar('Anuncio eliminado')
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
        <div><h1>Anuncios</h1><p className="texto-suave">Comunicados oficiales de la universidad</p></div>
        {admin && <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="megaphone" size={17} /> Nuevo anuncio</button>}
      </header>
      <div className="barra-filtros">
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {Object.entries(CATEGORIAS_ANUNCIO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {admin && (
          <label className="interruptor"><input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} />
            <span className="interruptor-pista" aria-hidden="true" /><span>Incluir vencidos y programados</span></label>
        )}
      </div>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!anuncios && !error && <Cargando />}
      {visibles?.length === 0 && <Vacio icono="megaphone">No hay anuncios.</Vacio>}
      <div className="form">
        {visibles?.map((a) => (
          <article key={a.id} className={`tarjeta anuncio ${a.fijado ? 'fijado' : ''}`}>
            <header>
              <h3>{a.fijado && <Icon name="star" size={15} className="texto-dorado" />} {a.titulo}</h3>
              <span className={`chip ${claseCategoria(a.categoria)}`}>{CATEGORIAS_ANUNCIO[a.categoria]}</span>
            </header>
            <p>{a.contenido}</p>
            <footer>
              <span>{a.autor ?? 'Universidad'} · {haceCuanto(`${a.publicadoDesde}T08:00:00`)}</span>
              {a.audiencia !== 'TODOS' && <span className="chip">Para {AUDIENCIAS[a.audiencia].toLowerCase()}</span>}
              {a.recintoNombre && <span className="chip"><Icon name="mapPin" size={11} /> {a.recintoNombre}</span>}
              {a.publicadoHasta && <span>Vigente hasta el {formatoFecha(a.publicadoHasta)}</span>}
              {admin && !a.vigente && <span className="badge estado-anulada">No vigente</span>}
              {admin && <span style={{ marginLeft: 'auto' }}>
                <button className="btn-icono" onClick={() => setEditando(a)} aria-label={`Editar ${a.titulo}`}><Icon name="edit" size={15} /></button>
                <button className="btn-icono peligro" onClick={() => setPorEliminar(a)} aria-label={`Eliminar ${a.titulo}`}><Icon name="trash" size={15} /></button>
              </span>}
            </footer>
          </article>
        ))}
      </div>
      {editando && (
        <Modal titulo={editando.id ? 'Editar anuncio' : 'Nuevo anuncio'} ancho="grande" onClose={() => setEditando(null)}>
          <AnuncioForm anuncio={editando} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Anuncio actualizado' : 'Anuncio publicado'); recargar() }} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar anuncio" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.titulo}</strong>?</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
