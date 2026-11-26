import { useState } from 'react'
import { carreraService, leerError, materiaService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { limpiarNulos, numeroONulo, useDatos, useFormulario } from '../utils/hooks'

function CarreraForm({ carrera, onGuardado, onCancelar }) {
  const editando = Boolean(carrera?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { codigo: '', nombre: '', facultad: '', titulo: '', creditosTotales: '', duracionPeriodos: 12, descripcion: '', activa: true, ...limpiarNulos(carrera) },
    (f) => {
      const cuerpo = { ...f, creditosTotales: numeroONulo(f.creditosTotales), duracionPeriodos: numeroONulo(f.duracionPeriodos) }
      return editando ? carreraService.actualizar(carrera.id, cuerpo) : carreraService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Código *" error={errores.codigo}>{input('codigo', { maxLength: 10, placeholder: 'ISW', autoFocus: true })}</Campo>
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 120 })}</Campo>
      </div>
      <Campo label="Facultad *" error={errores.facultad}>{input('facultad', { maxLength: 120 })}</Campo>
      <Campo label="Título que otorga" error={errores.titulo}>{input('titulo', { maxLength: 150 })}</Campo>
      <div className="fila">
        <Campo label="Créditos totales" error={errores.creditosTotales}>{input('creditosTotales', { type: 'number', min: 0 })}</Campo>
        <Campo label="Duración (cuatrimestres)" error={errores.duracionPeriodos}>{input('duracionPeriodos', { type: 'number', min: 1, max: 30 })}</Campo>
      </div>
      <Campo label="Descripción" error={errores.descripcion}><textarea name="descripcion" rows={3} value={form.descripcion} onChange={cambiar} /></Campo>
      <label className="interruptor">
        <input type="checkbox" name="activa" checked={form.activa} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" /><span><strong>Activa</strong><small className="texto-suave">Admite nuevos estudiantes</small></span>
      </label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear carrera'}</button>
      </footer>
    </form>
  )
}

/** Pensum: materias por cuatrimestre sugerido. */
function Pensum({ carrera, notificar }) {
  const { datos: pensum, error, recargar } = useDatos(() => carreraService.pensum(carrera.id), [carrera.id])
  const { datos: materias } = useDatos(() => materiaService.listar(), [])
  const [materiaId, setMateriaId] = useState('')
  const [periodo, setPeriodo] = useState(1)

  const agregar = async () => {
    try {
      await carreraService.agregarAlPensum(carrera.id, Number(materiaId), Number(periodo))
      setMateriaId('')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const quitar = async (m) => {
    try {
      await carreraService.quitarDelPensum(carrera.id, m.materiaId)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!pensum) return <Cargando />
  const porPeriodo = Object.entries(pensum.reduce((acc, m) => ({ ...acc, [m.periodoSugerido]: [...(acc[m.periodoSugerido] ?? []), m] }), {}))
  const enPensum = new Set(pensum.map((m) => m.materiaId))
  const creditos = pensum.reduce((s, m) => s + m.creditos, 0)

  return (
    <div className="form">
      <p className="texto-suave">{pensum.length} materias · {creditos} créditos en el pensum (de {carrera.creditosTotales} de la carrera)</p>
      {porPeriodo.map(([p, lista]) => (
        <div key={p}>
          <p className="form-seccion">Cuatrimestre {p} <small className="texto-suave">{lista.reduce((s, m) => s + m.creditos, 0)} créditos</small></p>
          <ul className="lista-simple">
            {lista.map((m) => (
              <li key={m.materiaId} className="fila-lista">
                <div><strong>{m.codigo}</strong> {m.nombre} · {m.creditos} créditos
                  {m.prerrequisitos && <><br /><small className="texto-suave">Prerrequisitos: {m.prerrequisitos}</small></>}</div>
                <button className="btn-icono peligro" onClick={() => quitar(m)} aria-label={`Quitar ${m.codigo}`}><Icon name="x" size={15} /></button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="form-seccion">Agregar materia</p>
      <div className="fila" style={{ gridTemplateColumns: '1fr 140px auto', alignItems: 'end' }}>
        <Campo label="Materia">
          <select value={materiaId} onChange={(e) => setMateriaId(e.target.value)}>
            <option value="">Elige una materia</option>
            {materias?.filter((m) => !enPensum.has(m.id)).map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Cuatrimestre"><input type="number" min={1} max={20} value={periodo} onChange={(e) => setPeriodo(e.target.value)} /></Campo>
        <button className="btn btn-primario" disabled={!materiaId} onClick={agregar}><Icon name="plus" size={16} /> Agregar</button>
      </div>
    </div>
  )
}

export default function CarrerasPage({ notificar }) {
  const { datos: carreras, error, recargar } = useDatos(() => carreraService.listar(), [])
  const [editando, setEditando] = useState(null)
  const [pensum, setPensum] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)

  const eliminar = async () => {
    try {
      await carreraService.eliminar(porEliminar.id)
      notificar('Carrera eliminada')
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
        <div><h1>Carreras y pensum</h1><p className="texto-suave">Programas académicos y su plan de estudios</p></div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="plus" size={17} /> Nueva carrera</button>
      </header>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!carreras && !error && <Cargando />}
      {carreras?.length === 0 && <Vacio icono="book">Aún no hay carreras.</Vacio>}
      <div className="rejilla-tarjetas">
        {carreras?.map((c) => (
          <article key={c.id} className={`tarjeta depto-tarjeta ${c.activa ? '' : 'inactiva'}`}>
            <header>
              <span className="stat-icono"><Icon name="graduation" size={20} /></span>
              <div><h3>{c.nombre}</h3><span className="texto-suave texto-chico">{c.codigo} · {c.facultad}</span></div>
            </header>
            <dl>
              <div><dt>Título</dt><dd>{c.titulo ?? '—'}</dd></div>
              <div><dt>Pensum</dt><dd>{c.materias} materias · {c.creditosPensum} de {c.creditosTotales} créditos</dd></div>
              <div><dt>Estudiantes activos</dt><dd>{c.estudiantesActivos}</dd></div>
            </dl>
            <footer>
              <button className="btn-enlace" onClick={() => setPensum(c)}>Pensum</button>
              <button className="btn-enlace" onClick={() => setEditando(c)}>Editar</button>
              <button className="btn-enlace texto-peligro" onClick={() => setPorEliminar(c)}>Eliminar</button>
            </footer>
          </article>
        ))}
      </div>
      {editando && (
        <Modal titulo={editando.id ? 'Editar carrera' : 'Nueva carrera'} onClose={() => setEditando(null)}>
          <CarreraForm carrera={editando} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Carrera actualizada' : 'Carrera creada'); recargar() }} />
        </Modal>
      )}
      {pensum && (
        <Modal titulo={`Pensum · ${pensum.nombre}`} subtitulo={pensum.titulo} ancho="grande" onClose={() => { setPensum(null); recargar() }}>
          <Pensum carrera={pensum} notificar={notificar} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar carrera" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.nombre}</strong>? Solo es posible si no tiene estudiantes.</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
