import { useCallback, useState } from 'react'
import { leerError, pacienteService } from '../api/clinicaService'
import { BotonesConfirmar, Buscador, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import ModalesClinicos from '../components/ModalesClinicos'
import { edadTexto, iniciales, nombreCompleto } from '../utils/formato'
import { useDatos, useRetardo } from '../utils/hooks'

export default function PacientesPage({ notificar }) {
  const [busqueda, setBusqueda] = useState('')
  const q = useRetardo(busqueda)
  const { datos: pacientes, error, cargando, recargar } = useDatos(() => pacienteService.listar({ q }), [q])
  const [modal, setModal] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)
  const cerrarEliminar = useCallback(() => setPorEliminar(null), [])

  const eliminar = async () => {
    try {
      await pacienteService.eliminar(porEliminar.id)
      notificar('Paciente eliminado')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorEliminar(null)
    }
  }

  const total = pacientes?.length ?? 0

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Pacientes</h1>
          <p className="texto-suave">{total} {total === 1 ? 'paciente' : 'pacientes'}{q ? ' encontrados' : ' registrados'}</p>
        </div>
        <button className="btn btn-primario" onClick={() => setModal({ tipo: 'paciente' })}>
          <Icon name="userPlus" size={17} /> Nuevo paciente
        </button>
      </header>

      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por nombre, cédula, teléfono o seguro…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !pacientes && cargando ? <Cargando />
          : total === 0 ? <Vacio>{q ? 'Ningún paciente coincide con la búsqueda.' : 'Aún no hay pacientes registrados.'}</Vacio>
            : (
              <div className="tarjeta tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Cédula</th>
                      <th>Edad</th>
                      <th>Teléfono</th>
                      <th>Seguro</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {pacientes.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <a className="persona-celda" href={`#/pacientes/${p.id}`}>
                            <span className="avatar">{iniciales(p)}</span>
                            <div>
                              <strong>{nombreCompleto(p)}</strong>
                              {p.alergias
                                ? <span className="texto-peligro texto-chico"><Icon name="alert" size={12} /> Alergias: {p.alergias}</span>
                                : <span className="texto-suave">{p.email || 'Sin alergias conocidas'}</span>}
                            </div>
                          </a>
                        </td>
                        <td data-label="Cédula" className="tabular">{p.cedula}</td>
                        <td data-label="Edad">{edadTexto(p.edad)}</td>
                        <td data-label="Teléfono">{p.telefono || <span className="texto-suave">—</span>}</td>
                        <td data-label="Seguro">{p.seguroMedico ? <span className="chip">{p.seguroMedico}</span> : <span className="texto-suave">Privado</span>}</td>
                        <td className="acciones">
                          <a className="btn-icono" href={`#/pacientes/${p.id}`} title="Ver expediente" aria-label={`Expediente de ${p.nombre}`}>
                            <Icon name="file" size={17} />
                          </a>
                          <button className="btn-icono" onClick={() => setModal({ tipo: 'cita', cita: { pacienteId: p.id } })} title="Agendar cita" aria-label={`Agendar cita a ${p.nombre}`}>
                            <Icon name="calendar" size={17} />
                          </button>
                          <button className="btn-icono" onClick={() => setModal({ tipo: 'paciente', paciente: p })} title="Editar" aria-label={`Editar a ${p.nombre}`}>
                            <Icon name="edit" size={17} />
                          </button>
                          <button className="btn-icono peligro" onClick={() => setPorEliminar(p)} title="Eliminar" aria-label={`Eliminar a ${p.nombre}`}>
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
        <Modal titulo="Eliminar paciente" onClose={cerrarEliminar}>
          <p className="confirmar">
            ¿Seguro que deseas eliminar a <strong>{nombreCompleto(porEliminar)}</strong>?
            Solo es posible si no tiene citas ni historial clínico.
          </p>
          <BotonesConfirmar onCancelar={cerrarEliminar} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
