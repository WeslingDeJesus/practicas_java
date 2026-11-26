import { useState } from 'react'
import { docenteService, leerError } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Credencial from '../components/Credencial'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { limpiarNulos, useDatos, useFormulario, useRetardo } from '../utils/hooks'

function DocenteForm({ docente, onGuardado, onCancelar }) {
  const editando = Boolean(docente?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { codigo: '', cedula: '', nombres: '', apellidos: '', email: '', telefono: '', especialidad: '', gradoAcademico: '', activo: true, crearCuenta: true, ...limpiarNulos(docente) },
    (f) => (editando ? docenteService.actualizar(docente.id, f) : docenteService.crear(f)),
    onGuardado,
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Nombres *" error={errores.nombres}>{input('nombres', { maxLength: 60, autoFocus: true })}</Campo>
        <Campo label="Apellidos *" error={errores.apellidos}>{input('apellidos', { maxLength: 60 })}</Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Código" error={errores.codigo}>{input('codigo', { placeholder: editando ? '' : 'Automático', disabled: editando, maxLength: 10 })}</Campo>
        <Campo label="Cédula" error={errores.cedula}>{input('cedula', { placeholder: '000-0000000-0', maxLength: 13 })}</Campo>
        <Campo label="Grado académico" error={errores.gradoAcademico}>
          <select name="gradoAcademico" value={form.gradoAcademico} onChange={cambiar}>
            <option value="">—</option>{['Licenciatura', 'Especialidad', 'Maestría', 'Doctorado'].map((g) => <option key={g}>{g}</option>)}
          </select>
        </Campo>
      </div>
      <div className="fila">
        <Campo label="Correo" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
        <Campo label="Teléfono" error={errores.telefono}>{input('telefono', { maxLength: 20 })}</Campo>
      </div>
      <Campo label="Especialidad" error={errores.especialidad}>{input('especialidad', { maxLength: 120 })}</Campo>
      <label className="interruptor">
        <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" /><span><strong>Activo</strong><small className="texto-suave">Solo los activos pueden recibir secciones</small></span>
      </label>
      {!editando && (
        <label className="interruptor">
          <input type="checkbox" name="crearCuenta" checked={form.crearCuenta} onChange={cambiar} />
          <span className="interruptor-pista" aria-hidden="true" /><span><strong>Crear cuenta de acceso</strong><small className="texto-suave">Usuario: inicial + primer apellido</small></span>
        </label>
      )}
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar docente'}</button>
      </footer>
    </form>
  )
}

export default function DocentesPage({ notificar }) {
  const [buscar, setBuscar] = useState('')
  const q = useRetardo(buscar)
  const { datos: docentes, error, recargar } = useDatos(() => docenteService.listar({ buscar: q }), [q])
  const [editando, setEditando] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)
  const [credencial, setCredencial] = useState(null)

  const crearCuenta = async (d) => {
    try {
      const c = await docenteService.crearCuenta(d.id)
      setCredencial({ titulo: d.nombreCompleto, cuenta: c })
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const eliminar = async () => {
    try {
      await docenteService.eliminar(porEliminar.id)
      notificar('Docente eliminado')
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
        <div><h1>Docentes</h1><p className="texto-suave">Profesores, su especialidad y carga del período actual</p></div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="userPlus" size={17} /> Nuevo docente</button>
      </header>
      <div className="barra-filtros"><Buscador valor={buscar} onCambio={setBuscar} placeholder="Buscar por nombre, código, cédula o especialidad…" /></div>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!docentes && !error && <Cargando />}
      {docentes?.length === 0 && <Vacio icono="briefcase">No hay docentes.</Vacio>}
      {docentes?.length > 0 && (
        <section className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Docente</th><th>Código</th><th>Especialidad</th><th>Contacto</th><th className="num">Secciones actuales</th><th /></tr></thead>
            <tbody>
              {docentes.map((d) => (
                <tr key={d.id} className={d.activo ? '' : 'fila-inactiva'}>
                  <td><strong>{d.apellidos}, {d.nombres}</strong><br /><small className="texto-suave">{d.gradoAcademico ?? '—'}{!d.activo && ' · Inactivo'}</small></td>
                  <td className="tabular">{d.codigo}</td>
                  <td>{d.especialidad ?? '—'}</td>
                  <td>{d.email ?? '—'}<br /><small className="texto-suave">{d.telefono}</small></td>
                  <td className="num">{d.seccionesActuales}</td>
                  <td className="acciones">
                    <button className="btn-icono" onClick={() => crearCuenta(d)} title="Crear cuenta de acceso" aria-label={`Crear cuenta de ${d.nombreCompleto}`}><Icon name="key" size={16} /></button>
                    <button className="btn-icono" onClick={() => setEditando(d)} aria-label={`Editar ${d.nombreCompleto}`}><Icon name="edit" size={16} /></button>
                    <button className="btn-icono peligro" onClick={() => setPorEliminar(d)} aria-label={`Eliminar ${d.nombreCompleto}`}><Icon name="trash" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {editando && (
        <Modal titulo={editando.id ? 'Editar docente' : 'Nuevo docente'} ancho="grande" onClose={() => setEditando(null)}>
          <DocenteForm docente={editando} onCancelar={() => setEditando(null)} onGuardado={(r) => {
            const nuevo = !editando.id
            setEditando(null)
            recargar()
            if (nuevo) setCredencial({ titulo: r.docente.nombreCompleto, cuenta: r.cuenta, aviso: r.avisoCuenta })
            else notificar('Docente actualizado')
          }} />
        </Modal>
      )}
      {credencial && (
        <Modal titulo="Cuenta del docente" subtitulo={credencial.titulo} onClose={() => setCredencial(null)}>
          <Credencial cuenta={credencial.cuenta} aviso={credencial.aviso} />
          <footer className="form-acciones"><button className="btn btn-primario" onClick={() => setCredencial(null)}>Listo</button></footer>
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar docente" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar a <strong>{porEliminar.nombreCompleto}</strong>? Si tiene secciones asignadas, desactívalo en su lugar.</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
