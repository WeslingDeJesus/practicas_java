import { useCallback, useState } from 'react'
import { departamentoService, empleadoService, leerError } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { dinero, formatoFecha, iniciales } from '../utils/formato'
import { limpiarNulos, NIVEL, numeroONulo, useDatos, useFormulario, useRetardo, useSesion } from '../utils/hooks'

function EmpleadoForm({ empleado, departamentos, onGuardado, onCancelar }) {
  const editando = Boolean(empleado?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      codigo: '', cedula: '', nombre: '', apellido: '', cargo: '', salarioMensual: '', email: '', telefono: '', fechaIngreso: '',
      ...limpiarNulos(empleado), departamentoId: empleado?.departamento?.id ?? '', activo: empleado?.activo ?? true,
    },
    (f) => {
      const cuerpo = {
        ...f, departamentoId: numeroONulo(f.departamentoId), salarioMensual: numeroONulo(f.salarioMensual),
        fechaIngreso: f.fechaIngreso || null,
      }
      return editando ? empleadoService.actualizar(empleado.id, cuerpo) : empleadoService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila fila-3">
        <Campo label="Código *" error={errores.codigo}>{input('codigo', { maxLength: 20, placeholder: 'E-1001', autoFocus: true })}</Campo>
        <Campo label="Cédula *" error={errores.cedula}>{input('cedula', { maxLength: 20, placeholder: '001-0000000-0' })}</Campo>
        <Campo label="Fecha de ingreso" error={errores.fechaIngreso}>{input('fechaIngreso', { type: 'date' })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 60 })}</Campo>
        <Campo label="Apellido *" error={errores.apellido}>{input('apellido', { maxLength: 60 })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Cargo *" error={errores.cargo}>{input('cargo', { maxLength: 80 })}</Campo>
        <Campo label="Departamento *" error={errores.departamentoId}>
          <select name="departamentoId" value={form.departamentoId} onChange={cambiar}>
            <option value="">Selecciona…</option>
            {departamentos.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Salario mensual *" error={errores.salarioMensual}>{input('salarioMensual', { type: 'number', min: 1, step: '0.01' })}</Campo>
        <Campo label="Email" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
        <Campo label="Teléfono" error={errores.telefono}>{input('telefono', { maxLength: 20 })}</Campo>
      </div>
      <label className="interruptor">
        <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" />
        <span><strong>Activo</strong><small className="texto-suave">Los inactivos no pueden registrar horas extra</small></span>
      </label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar empleado'}</button>
      </footer>
    </form>
  )
}

export default function EmpleadosPage({ notificar }) {
  const { config, puede } = useSesion()
  const gestiona = puede(NIVEL.RRHH)
  const [busqueda, setBusqueda] = useState('')
  const [departamentoId, setDepartamentoId] = useState('')
  const q = useRetardo(busqueda)
  const { datos: empleados, error, cargando, recargar } = useDatos(() => empleadoService.listar({ q, departamentoId }), [q, departamentoId])
  const { datos: departamentos } = useDatos(() => departamentoService.listar(), [])
  const [editando, setEditando] = useState(null) // {} nuevo | empleado
  const [porEliminar, setPorEliminar] = useState(null)
  const cerrarEliminar = useCallback(() => setPorEliminar(null), [])

  const eliminar = async () => {
    try {
      await empleadoService.eliminar(porEliminar.id)
      notificar('Empleado eliminado')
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
        <div>
          <h1>Empleados</h1>
          <p className="texto-suave">{empleados ? `${empleados.filter((e) => e.activo).length} activos de ${empleados.length}` : ' '}{!gestiona && ' · tu equipo'}</p>
        </div>
        {gestiona && <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="userPlus" size={17} /> Nuevo empleado</button>}
      </header>

      <div className="barra-filtros">
        <select value={departamentoId} onChange={(e) => setDepartamentoId(e.target.value)} aria-label="Departamento">
          <option value="">Todos los departamentos</option>
          {departamentos?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
        </select>
      </div>
      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre, código, cédula o cargo…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !empleados && cargando ? <Cargando />
          : empleados.length === 0 ? <Vacio icono="users">No hay empleados que coincidan.</Vacio>
            : (
              <div className="tarjeta tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Empleado</th><th>Cargo</th><th>Departamento</th>
                      {gestiona && <th className="derecha">Salario</th>}
                      <th>Ingreso</th><th>Estado</th>{gestiona && <th aria-label="Acciones" />}
                    </tr>
                  </thead>
                  <tbody>
                    {empleados.map((e) => (
                      <tr key={e.id} className={e.activo ? '' : 'fila-inactiva'}>
                        <td>
                          <div className="persona-celda">
                            <span className="avatar">{iniciales(e.nombreCompleto)}</span>
                            <div>
                              <strong>{e.nombreCompleto}</strong>
                              <span className="texto-suave">{e.codigo} · {e.cedula}</span>
                            </div>
                          </div>
                        </td>
                        <td data-label="Cargo">{e.cargo}</td>
                        <td data-label="Departamento"><span className="chip">{e.departamento.nombre}</span></td>
                        {gestiona && <td data-label="Salario" className="tabular derecha">{dinero(e.salarioMensual, config?.moneda)}</td>}
                        <td data-label="Ingreso" className="tabular">{formatoFecha(e.fechaIngreso)}</td>
                        <td data-label="Estado"><span className={`badge ${e.activo ? 'estado-aprobada' : 'estado-anulada'}`}>{e.activo ? 'Activo' : 'Inactivo'}</span></td>
                        {gestiona && (
                          <td className="acciones">
                            <button className="btn-icono" onClick={() => setEditando(e)} title="Editar" aria-label={`Editar a ${e.nombreCompleto}`}><Icon name="edit" size={17} /></button>
                            <button className="btn-icono peligro" onClick={() => setPorEliminar(e)} title="Eliminar" aria-label={`Eliminar a ${e.nombreCompleto}`}><Icon name="trash" size={17} /></button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

      {editando && (
        <Modal titulo={editando.id ? 'Editar empleado' : 'Nuevo empleado'} onClose={() => setEditando(null)} ancho="grande">
          <EmpleadoForm empleado={editando} departamentos={departamentos ?? []} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Empleado actualizado' : 'Empleado registrado'); recargar() }} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar empleado" onClose={cerrarEliminar}>
          <p className="confirmar">¿Eliminar a <strong>{porEliminar.nombreCompleto}</strong>? Si tiene horas extra, usuario o un departamento a cargo no se podrá: márcalo como inactivo.</p>
          <BotonesConfirmar onCancelar={cerrarEliminar} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
