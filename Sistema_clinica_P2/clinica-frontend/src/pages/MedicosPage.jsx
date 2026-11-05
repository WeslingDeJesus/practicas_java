import { useCallback, useState } from 'react'
import { leerError, medicoService } from '../api/clinicaService'
import { BotonesConfirmar, Buscador, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import ModalesClinicos from '../components/ModalesClinicos'
import { iniciales, nombreMedico } from '../utils/formato'
import { useDatos, useRetardo } from '../utils/hooks'

export default function MedicosPage({ notificar }) {
  const [busqueda, setBusqueda] = useState('')
  const q = useRetardo(busqueda)
  const { datos: medicos, error, cargando, recargar } = useDatos(() => medicoService.listar({ q }), [q])
  const [modal, setModal] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)
  const cerrarEliminar = useCallback(() => setPorEliminar(null), [])

  const eliminar = async () => {
    try {
      await medicoService.eliminar(porEliminar.id)
      notificar('Médico eliminado')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorEliminar(null)
    }
  }

  const activos = medicos?.filter((m) => m.activo).length ?? 0

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Médicos</h1>
          <p className="texto-suave">{activos} activos de {medicos?.length ?? 0} registrados</p>
        </div>
        <button className="btn btn-primario" onClick={() => setModal({ tipo: 'medico' })}>
          <Icon name="plus" size={17} /> Nuevo médico
        </button>
      </header>

      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre, especialidad o exequátur…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !medicos && cargando ? <Cargando />
          : medicos.length === 0 ? <Vacio icono="doctor">{q ? 'Ningún médico coincide con la búsqueda.' : 'Aún no hay médicos registrados.'}</Vacio>
            : (
              <div className="tarjeta tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Médico</th>
                      <th>Especialidad</th>
                      <th>Exequátur</th>
                      <th>Consultorio / horario</th>
                      <th>Estado</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {medicos.map((m) => (
                      <tr key={m.id} className={m.activo ? '' : 'fila-inactiva'}>
                        <td>
                          <div className="persona-celda">
                            <span className="avatar">{iniciales(m)}</span>
                            <div>
                              <strong>{nombreMedico(m)}</strong>
                              <span className="texto-suave">{[m.telefono, m.email].filter(Boolean).join(' · ') || '—'}</span>
                            </div>
                          </div>
                        </td>
                        <td data-label="Especialidad"><span className="chip">{m.especialidad}</span></td>
                        <td data-label="Exequátur" className="tabular">{m.exequatur}</td>
                        <td data-label="Consultorio">
                          <span className="celda-doble">
                            {m.consultorio ? `Consultorio ${m.consultorio}` : '—'}
                            <span className="texto-suave">{m.horario}</span>
                          </span>
                        </td>
                        <td data-label="Estado">
                          <span className={`badge ${m.activo ? 'estado-completada' : 'estado-cancelada'}`}>{m.activo ? 'Activo' : 'Inactivo'}</span>
                        </td>
                        <td className="acciones">
                          <button className="btn-icono" onClick={() => setModal({ tipo: 'medico', medico: m })} title="Editar" aria-label={`Editar a ${m.nombre}`}>
                            <Icon name="edit" size={17} />
                          </button>
                          <button className="btn-icono peligro" onClick={() => setPorEliminar(m)} title="Eliminar" aria-label={`Eliminar a ${m.nombre}`}>
                            <Icon name="trash" size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

      <ModalesClinicos modal={modal} setModal={setModal} notificar={notificar} onCambio={recargar} />

      {porEliminar && (
        <Modal titulo="Eliminar médico" onClose={cerrarEliminar}>
          <p className="confirmar">
            ¿Eliminar a <strong>{nombreMedico(porEliminar)}</strong>? Si ya tiene citas o consultas
            no se podrá eliminar: en ese caso edítalo y márcalo como inactivo.
          </p>
          <BotonesConfirmar onCancelar={cerrarEliminar} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
