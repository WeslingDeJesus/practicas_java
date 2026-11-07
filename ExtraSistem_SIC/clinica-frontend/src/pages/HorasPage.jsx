import { useState } from 'react'
import { departamentoService, empleadoService, horaExtraService } from '../api/servicio'
import { Buscador, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import DetalleHoraExtra from '../components/DetalleHoraExtra'
import HoraExtraForm from '../components/HoraExtraForm'
import Icon from '../components/Icon'
import { EstadoBadge, TipoDiaChip } from '../components/Insignias'
import Modal from '../components/Modal'
import { dinero, ESTADOS, formatoFecha, horario, horas, rangoMes } from '../utils/formato'
import { NIVEL, useDatos, useRetardo, useSesion } from '../utils/hooks'

export default function HorasPage({ notificar }) {
  const { usuario, config, puede } = useSesion()
  const esSupervisor = puede(NIVEL.SUPERVISOR)
  const tieneEmpleado = Boolean(usuario.empleadoId)
  const [alcance, setAlcance] = useState(esSupervisor ? 'todas' : 'mias')
  const [filtros, setFiltros] = useState({ desde: rangoMes(-1).desde, hasta: rangoMes(0).hasta, estado: '', departamentoId: '', empleadoId: '' })
  const [busqueda, setBusqueda] = useState('')
  const q = useRetardo(busqueda)
  const [registrando, setRegistrando] = useState(false)
  const [detalle, setDetalle] = useState(null)
  const moneda = config?.moneda ?? 'RD$'

  const { datos: registros, error, cargando, recargar } = useDatos(
    () => horaExtraService.listar({ ...filtros, q, alcance: alcance === 'mias' ? 'mias' : '' }),
    [filtros, q, alcance],
  )
  const { datos: departamentos } = useDatos(() => (puede(NIVEL.RRHH) ? departamentoService.listar() : Promise.resolve([])), [])
  const { datos: empleados } = useDatos(() => (esSupervisor ? empleadoService.listar() : Promise.resolve([])), [])

  const filtro = (e) => setFiltros((f) => ({ ...f, [e.target.name]: e.target.value }))
  const vigentes = registros?.filter((h) => h.estado !== 'RECHAZADA' && h.estado !== 'ANULADA') ?? []
  const totalHoras = vigentes.reduce((s, h) => s + h.horasTotales, 0)
  const totalMonto = vigentes.reduce((s, h) => s + Number(h.monto), 0)
  const verEmpleado = alcance !== 'mias'

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Horas extra</h1>
          <p className="texto-suave">
            {registros ? `${registros.length} solicitudes · ${horas(totalHoras)} · ${dinero(totalMonto, moneda)} (sin rechazadas ni anuladas)` : 'Solicitudes registradas'}
          </p>
        </div>
        {(tieneEmpleado || esSupervisor) && (
          <button className="btn btn-primario" onClick={() => setRegistrando(true)}><Icon name="plus" size={17} /> Registrar horas</button>
        )}
      </header>

      <div className="barra-filtros">
        {esSupervisor && tieneEmpleado && (
          <div className="segmentado sin-margen" role="tablist">
            <button role="tab" aria-selected={alcance === 'todas'} className={alcance === 'todas' ? 'activo' : ''} onClick={() => setAlcance('todas')}>
              {puede(NIVEL.RRHH) ? 'Todas' : 'Mi equipo'}
            </button>
            <button role="tab" aria-selected={alcance === 'mias'} className={alcance === 'mias' ? 'activo' : ''} onClick={() => setAlcance('mias')}>Mías</button>
          </div>
        )}
        <div className="navegador-fecha">
          <input type="date" name="desde" value={filtros.desde} onChange={filtro} aria-label="Desde" />
          <span className="texto-suave">a</span>
          <input type="date" name="hasta" value={filtros.hasta} onChange={filtro} aria-label="Hasta" />
        </div>
        <select name="estado" value={filtros.estado} onChange={filtro} aria-label="Estado">
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
        </select>
        {puede(NIVEL.RRHH) && (
          <select name="departamentoId" value={filtros.departamentoId} onChange={filtro} aria-label="Departamento">
            <option value="">Todos los departamentos</option>
            {departamentos?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        )}
        {esSupervisor && alcance !== 'mias' && (
          <select name="empleadoId" value={filtros.empleadoId} onChange={filtro} aria-label="Empleado">
            <option value="">Todos los empleados</option>
            {empleados?.map((e) => <option key={e.id} value={e.id}>{e.nombreCompleto}</option>)}
          </select>
        )}
      </div>

      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por empleado, código, motivo o número…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !registros && cargando ? <Cargando />
          : registros.length === 0 ? <Vacio icono="clock">No hay solicitudes con estos filtros.</Vacio>
            : (
              <div className="tarjeta tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      {verEmpleado && <th>Empleado</th>}
                      <th>Horario</th>
                      <th>Horas</th>
                      <th>Tipo</th>
                      <th className="derecha">Monto</th>
                      <th>Estado</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {registros.map((h) => (
                      <tr key={h.id} className={`fila-clic ${h.estado === 'ANULADA' || h.estado === 'RECHAZADA' ? 'fila-inactiva' : ''}`} onClick={() => setDetalle(h.id)}>
                        <td>
                          <span className="celda-doble">
                            <strong className="tabular">{formatoFecha(h.fecha)}</strong>
                            <span className="texto-suave">#{h.id}</span>
                          </span>
                        </td>
                        {verEmpleado && (
                          <td data-label="Empleado">
                            <span className="celda-doble">
                              {h.empleado.nombreCompleto}
                              <span className="texto-suave">{h.empleado.departamento.nombre}</span>
                            </span>
                          </td>
                        )}
                        <td data-label="Horario" className="tabular">{horario(h.horaInicio, h.horaFin)}</td>
                        <td data-label="Horas">
                          <span className="celda-doble tabular">
                            <strong>{horas(h.horasTotales)}</strong>
                            {h.horasNocturnas > 0 && <span className="texto-suave"><Icon name="moon" size={12} /> {horas(h.horasNocturnas)} nocturnas</span>}
                          </span>
                        </td>
                        <td data-label="Tipo">
                          <TipoDiaChip tipo={h.tipoDia} />
                          {h.excedeLimite && <span className="icono-aviso" title={h.avisoLimite}><Icon name="alert" size={15} /></span>}
                        </td>
                        <td data-label="Monto" className="tabular derecha">{dinero(h.monto, moneda)}</td>
                        <td data-label="Estado"><EstadoBadge estado={h.estado} /></td>
                        <td className="acciones">
                          <button className="btn-icono" onClick={(e) => { e.stopPropagation(); setDetalle(h.id) }} title="Ver detalle" aria-label={`Ver solicitud ${h.id}`}>
                            <Icon name="chevronRight" size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

      {registrando && (
        <Modal titulo="Registrar horas extra" subtitulo="Se enviarán a aprobación del supervisor" onClose={() => setRegistrando(false)} ancho="grande">
          <HoraExtraForm onCancelar={() => setRegistrando(false)}
            onGuardado={() => { setRegistrando(false); notificar('Horas registradas y enviadas a aprobación'); recargar() }} />
        </Modal>
      )}
      {detalle && <DetalleHoraExtra id={detalle} onClose={() => setDetalle(null)} onCambio={recargar} notificar={notificar} />}
    </>
  )
}
