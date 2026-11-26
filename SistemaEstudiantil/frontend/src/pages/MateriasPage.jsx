import { useState } from 'react'
import { carreraService, leerError, materiaService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { limpiarNulos, numeroONulo, useDatos, useFormulario, useRetardo } from '../utils/hooks'

function MateriaForm({ materia, onGuardado, onCancelar }) {
  const editando = Boolean(materia?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { codigo: '', nombre: '', creditos: 3, horasTeoricas: 3, horasPracticas: 0, descripcion: '', activa: true, ...limpiarNulos(materia) },
    (f) => {
      const cuerpo = { ...f, creditos: numeroONulo(f.creditos), horasTeoricas: numeroONulo(f.horasTeoricas), horasPracticas: numeroONulo(f.horasPracticas) }
      return editando ? materiaService.actualizar(materia.id, cuerpo) : materiaService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Código *" error={errores.codigo}>{input('codigo', { maxLength: 12, placeholder: 'ISW-101', autoFocus: true })}</Campo>
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 120 })}</Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Créditos *" error={errores.creditos}>{input('creditos', { type: 'number', min: 0, max: 10 })}</Campo>
        <Campo label="Horas teóricas" error={errores.horasTeoricas}>{input('horasTeoricas', { type: 'number', min: 0 })}</Campo>
        <Campo label="Horas prácticas" error={errores.horasPracticas}>{input('horasPracticas', { type: 'number', min: 0 })}</Campo>
      </div>
      <Campo label="Descripción" error={errores.descripcion}><textarea name="descripcion" rows={3} value={form.descripcion} onChange={cambiar} /></Campo>
      <label className="interruptor">
        <input type="checkbox" name="activa" checked={form.activa} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" /><span><strong>Activa</strong></span>
      </label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear materia'}</button>
      </footer>
    </form>
  )
}

function Prerrequisitos({ materia, todas, notificar }) {
  const { datos, error, recargar } = useDatos(() => materiaService.obtener(materia.id), [materia.id])
  const [nuevo, setNuevo] = useState('')
  const agregar = async () => {
    try {
      await materiaService.agregarPrerrequisito(materia.id, Number(nuevo))
      setNuevo('')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const quitar = async (p) => {
    try {
      await materiaService.quitarPrerrequisito(materia.id, p.id)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!datos) return <Cargando />
  const actuales = new Set(datos.listaPrerrequisitos.map((p) => p.id))
  return (
    <div className="form">
      <p className="texto-suave">Para inscribir {materia.codigo} el estudiante debe haber aprobado (nota de 70 o más):</p>
      {datos.listaPrerrequisitos.length === 0 && <p className="texto-suave">Sin prerrequisitos.</p>}
      <ul className="lista-simple">
        {datos.listaPrerrequisitos.map((p) => (
          <li key={p.id} className="fila-lista">
            <span><strong>{p.codigo}</strong> {p.nombre}</span>
            <button className="btn-icono peligro" onClick={() => quitar(p)} aria-label={`Quitar ${p.codigo}`}><Icon name="x" size={15} /></button>
          </li>
        ))}
      </ul>
      <div className="fila" style={{ gridTemplateColumns: '1fr auto', alignItems: 'end' }}>
        <Campo label="Agregar prerrequisito">
          <select value={nuevo} onChange={(e) => setNuevo(e.target.value)}>
            <option value="">Elige una materia</option>
            {todas.filter((m) => m.id !== materia.id && !actuales.has(m.id)).map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nombre}</option>)}
          </select>
        </Campo>
        <button className="btn btn-primario" disabled={!nuevo} onClick={agregar}><Icon name="plus" size={16} /> Agregar</button>
      </div>
    </div>
  )
}

export default function MateriasPage({ notificar }) {
  const [buscar, setBuscar] = useState('')
  const [carreraId, setCarreraId] = useState('')
  const q = useRetardo(buscar)
  const { datos: carreras } = useDatos(() => carreraService.listar(), [])
  const { datos: materias, error, recargar } = useDatos(() => materiaService.listar({ buscar: q, carreraId }), [q, carreraId])
  const { datos: todas } = useDatos(() => materiaService.listar(), [materias])
  const [editando, setEditando] = useState(null)
  const [requisitos, setRequisitos] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)

  const eliminar = async () => {
    try {
      await materiaService.eliminar(porEliminar.id)
      notificar('Materia eliminada')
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
        <div><h1>Materias</h1><p className="texto-suave">Asignaturas, créditos y prerrequisitos</p></div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="plus" size={17} /> Nueva materia</button>
      </header>
      <div className="barra-filtros">
        <Buscador valor={buscar} onCambio={setBuscar} placeholder="Buscar por código o nombre…" />
        <select value={carreraId} onChange={(e) => setCarreraId(e.target.value)} aria-label="Carrera">
          <option value="">Todas las carreras</option>
          {carreras?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!materias && !error && <Cargando />}
      {materias?.length === 0 && <Vacio icono="layers">No hay materias.</Vacio>}
      {materias?.length > 0 && (
        <section className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Código</th><th>Materia</th><th className="num">Créditos</th><th className="num">Horas T/P</th><th>Prerrequisitos</th><th className="num">Carreras</th><th /></tr></thead>
            <tbody>
              {materias.map((m) => (
                <tr key={m.id} className={m.activa ? '' : 'fila-inactiva'}>
                  <td className="tabular"><strong>{m.codigo}</strong></td>
                  <td>{m.nombre}</td>
                  <td className="num">{m.creditos}</td>
                  <td className="num">{m.horasTeoricas}/{m.horasPracticas}</td>
                  <td>{m.prerrequisitos ?? <span className="texto-suave">—</span>}</td>
                  <td className="num">{m.enCarreras}</td>
                  <td className="acciones">
                    <button className="btn-icono" onClick={() => setRequisitos(m)} title="Prerrequisitos" aria-label={`Prerrequisitos de ${m.codigo}`}><Icon name="layers" size={16} /></button>
                    <button className="btn-icono" onClick={() => setEditando(m)} aria-label={`Editar ${m.codigo}`}><Icon name="edit" size={16} /></button>
                    <button className="btn-icono peligro" onClick={() => setPorEliminar(m)} aria-label={`Eliminar ${m.codigo}`}><Icon name="trash" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {editando && (
        <Modal titulo={editando.id ? 'Editar materia' : 'Nueva materia'} onClose={() => setEditando(null)}>
          <MateriaForm materia={editando} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Materia actualizada' : 'Materia creada'); recargar() }} />
        </Modal>
      )}
      {requisitos && todas && (
        <Modal titulo={`Prerrequisitos · ${requisitos.codigo}`} subtitulo={requisitos.nombre} onClose={() => { setRequisitos(null); recargar() }}>
          <Prerrequisitos materia={requisitos} todas={todas} notificar={notificar} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar materia" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.codigo} {porEliminar.nombre}</strong>? Se quitará de los pensum. Si ya tiene secciones, desactívala.</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
