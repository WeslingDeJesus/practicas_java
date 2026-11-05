import { useState } from 'react'
import { consultaService } from '../api/clinicaService'
import { Buscador, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import ModalesClinicos from '../components/ModalesClinicos'
import { formatoFechaHora, iniciales, nombreCompleto, nombreMedico } from '../utils/formato'
import { useDatos, useRetardo } from '../utils/hooks'

/** Últimas consultas de toda la clínica, con búsqueda por paciente, cédula o diagnóstico. */
export default function ConsultasPage({ notificar }) {
  const [busqueda, setBusqueda] = useState('')
  const q = useRetardo(busqueda)
  const { datos: consultas, error, cargando, recargar } = useDatos(() => consultaService.listar({ q }), [q])
  const [modal, setModal] = useState(null)

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Consultas</h1>
          <p className="texto-suave">Historial clínico de todos los pacientes, más recientes primero</p>
        </div>
        <button className="btn btn-primario" onClick={() => setModal({ tipo: 'consulta' })}>
          <Icon name="plus" size={17} /> Consulta sin cita
        </button>
      </header>

      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por paciente, cédula, motivo o diagnóstico…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !consultas && cargando ? <Cargando />
          : consultas.length === 0 ? <Vacio icono="stethoscope">{q ? 'Ninguna consulta coincide con la búsqueda.' : 'Aún no hay consultas registradas.'}</Vacio>
            : (
              <div className="tarjeta tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Diagnóstico</th>
                      <th>Médico</th>
                      <th>Fecha</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {consultas.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <a className="persona-celda" href={`#/pacientes/${c.paciente.id}`}>
                            <span className="avatar">{iniciales(c.paciente)}</span>
                            <div>
                              <strong>{nombreCompleto(c.paciente)}</strong>
                              <span className="texto-suave">{c.motivo}</span>
                            </div>
                          </a>
                        </td>
                        <td data-label="Diagnóstico">{c.diagnostico}</td>
                        <td data-label="Médico">
                          <span className="celda-doble">
                            {nombreMedico(c.medico)}
                            <span className="texto-suave">{c.medico.especialidad}</span>
                          </span>
                        </td>
                        <td data-label="Fecha" className="texto-suave">{formatoFechaHora(c.fecha)}</td>
                        <td className="acciones">
                          <button className="btn-icono" onClick={() => setModal({ tipo: 'receta', consulta: c })} title="Emitir receta" aria-label="Emitir receta">
                            <Icon name="pill" size={17} />
                          </button>
                          <button className="btn-icono" onClick={() => setModal({ tipo: 'consulta', consulta: c })} title="Editar" aria-label="Editar consulta">
                            <Icon name="edit" size={17} />
                          </button>
                          <a className="btn-icono" href={`#/pacientes/${c.paciente.id}`} title="Ver expediente" aria-label="Ver expediente">
                            <Icon name="file" size={17} />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

      <ModalesClinicos modal={modal} setModal={setModal} notificar={notificar} onCambio={recargar} />
    </>
  )
}
