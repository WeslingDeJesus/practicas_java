import { useCallback, useState } from 'react'
import { departamentoService, empleadoService, leerError } from '../api/servicio'
import { Alerta, BotonesConfirmar, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { dinero } from '../utils/formato'
import { limpiarNulos, numeroONulo, useDatos, useFormulario, useSesion } from '../utils/hooks'

function DepartamentoForm({ departamento, onGuardado, onCancelar }) {
  const editando = Boolean(departamento?.id)
  const { datos: empleados } = useDatos(() => empleadoService.listar({ activos: true }), [])
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      codigo: '', nombre: '', centroCosto: '', presupuestoMensual: '',
      ...limpiarNulos(departamento), supervisorId: departamento?.supervisor?.id ?? '', activo: departamento?.activo ?? true,
    },
    (f) => {
      const cuerpo = { ...f, supervisorId: numeroONulo(f.supervisorId), presupuestoMensual: numeroONulo(f.presupuestoMensual) }
      return editando ? departamentoService.actualizar(departamento.id, cuerpo) : departamentoService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Código *" error={errores.codigo}>{input('codigo', { maxLength: 10, placeholder: 'OPE', autoFocus: true })}</Campo>
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 80 })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Centro de costo" error={errores.centroCosto}>{input('centroCosto', { maxLength: 20, placeholder: 'CC-100' })}</Campo>
        <Campo label="Presupuesto mensual de horas extra" error={errores.presupuestoMensual}>{input('presupuestoMensual', { type: 'number', min: 0, step: '0.01' })}</Campo>
      </div>
      <Campo label="Supervisor (aprueba en primer nivel)" error={errores.supervisorId}>
        <select name="supervisorId" value={form.supervisorId} onChange={cambiar}>
          <option value="">Sin supervisor (aprueba RRHH)</option>
          {empleados?.map((e) => <option key={e.id} value={e.id}>{e.nombreCompleto} · {e.cargo}</option>)}
        </select>
      </Campo>
      <p className="texto-suave texto-chico nota-form">El supervisor necesita un usuario con nivel Supervisor o superior para poder aprobar.</p>
      <label className="interruptor">
        <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" />
        <span><strong>Activo</strong></span>
      </label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear departamento'}</button>
      </footer>
    </form>
  )
}

export default function DepartamentosPage({ notificar }) {
  const { config } = useSesion()
  const { datos: departamentos, error, recargar } = useDatos(() => departamentoService.listar(), [])
  const [editando, setEditando] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)
  const cerrarEliminar = useCallback(() => setPorEliminar(null), [])

  const eliminar = async () => {
    try {
      await departamentoService.eliminar(porEliminar.id)
      notificar('Departamento eliminado')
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
          <h1>Departamentos</h1>
          <p className="texto-suave">Supervisor que aprueba, centro de costo y presupuesto mensual de horas extra</p>
        </div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="plus" size={17} /> Nuevo departamento</button>
      </header>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!departamentos && !error && <Cargando />}
      {departamentos?.length === 0 && <Vacio icono="building">Aún no hay departamentos.</Vacio>}

      {departamentos?.length > 0 && (
        <div className="rejilla-tarjetas">
          {departamentos.map((d) => (
            <article key={d.id} className={`tarjeta depto-tarjeta ${d.activo ? '' : 'inactiva'}`}>
              <header>
                <span className="stat-icono"><Icon name="building" size={20} /></span>
                <div>
                  <h3>{d.nombre}</h3>
                  <span className="texto-suave texto-chico">{d.codigo}{d.centroCosto && ` · ${d.centroCosto}`}{!d.activo && ' · Inactivo'}</span>
                </div>
              </header>
              <dl>
                <div><dt>Supervisor</dt><dd>{d.supervisor?.nombreCompleto ?? <span className="texto-suave">Sin asignar</span>}</dd></div>
                <div><dt>Presupuesto mensual</dt><dd className="tabular">{d.presupuestoMensual != null ? dinero(d.presupuestoMensual, config?.moneda) : '—'}</dd></div>
              </dl>
              <footer>
                <button className="btn-enlace" onClick={() => setEditando(d)}>Editar</button>
                <button className="btn-enlace texto-peligro" onClick={() => setPorEliminar(d)}>Eliminar</button>
              </footer>
            </article>
          ))}
        </div>
      )}

      {editando && (
        <Modal titulo={editando.id ? 'Editar departamento' : 'Nuevo departamento'} onClose={() => setEditando(null)}>
          <DepartamentoForm departamento={editando} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Departamento actualizado' : 'Departamento creado'); recargar() }} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar departamento" onClose={cerrarEliminar}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.nombre}</strong>? Solo es posible si no tiene empleados.</p>
          <BotonesConfirmar onCancelar={cerrarEliminar} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
