import { useState } from 'react'
import { citaService } from '../api/clinicaService'
import AgendaLista from '../components/AgendaLista'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import ModalesClinicos from '../components/ModalesClinicos'
import { SelectMedico } from '../components/Selectores'
import { ESTADOS_CITA, fechaISO, formatoFechaLarga, sumarDias } from '../utils/formato'
import { useDatos } from '../utils/hooks'

const VISTAS = [
  { clave: 'dia', etiqueta: 'Día', dias: 0 },
  { clave: 'semana', etiqueta: '7 días', dias: 6 },
  { clave: 'mes', etiqueta: '30 días', dias: 29 },
]

export default function CitasPage({ notificar }) {
  const [fecha, setFecha] = useState(fechaISO)
  const [vista, setVista] = useState('dia')
  const [medicoId, setMedicoId] = useState('')
  const [estado, setEstado] = useState('')
  const [modal, setModal] = useState(null)

  const { dias } = VISTAS.find((v) => v.clave === vista)
  const hasta = sumarDias(fecha, dias)
  const { datos: citas, error, cargando, recargar } = useDatos(
    () => citaService.listar({ desde: fecha, hasta, medicoId, estado }),
    [fecha, hasta, medicoId, estado],
  )

  const esHoy = fecha === fechaISO()
  const mover = (n) => setFecha((f) => sumarDias(f, n * (dias + 1)))

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Agenda de citas</h1>
          <p className="texto-suave primera-mayuscula">
            {dias === 0 ? formatoFechaLarga(fecha) : `${formatoFechaLarga(fecha)} — ${formatoFechaLarga(hasta)}`}
          </p>
        </div>
        <button className="btn btn-primario" onClick={() => setModal({ tipo: 'cita', cita: { fecha: fecha < fechaISO() ? fechaISO() : fecha } })}>
          <Icon name="plus" size={17} /> Agendar cita
        </button>
      </header>

      <div className="barra-filtros">
        <div className="navegador-fecha">
          <button className="btn-icono" onClick={() => mover(-1)} aria-label="Anterior"><Icon name="chevronLeft" /></button>
          <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} aria-label="Fecha" />
          <button className="btn-icono" onClick={() => mover(1)} aria-label="Siguiente"><Icon name="chevronRight" /></button>
          {!esHoy && <button className="btn-enlace" onClick={() => setFecha(fechaISO())}>Hoy</button>}
        </div>
        <div className="segmentado sin-margen" role="tablist">
          {VISTAS.map((v) => (
            <button key={v.clave} role="tab" aria-selected={vista === v.clave}
              className={vista === v.clave ? 'activo' : ''} onClick={() => setVista(v.clave)}>
              {v.etiqueta}
            </button>
          ))}
        </div>
        <SelectMedico value={medicoId} onChange={(e) => setMedicoId(e.target.value)} soloActivos={false} vacio="Todos los médicos" />
        <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado">
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS_CITA).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
        </select>
      </div>

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !citas && cargando ? <Cargando />
          : citas.length === 0 ? <Vacio icono="calendar">No hay citas en este periodo con los filtros seleccionados.</Vacio>
            : (
              <div className="tarjeta panel">
                <AgendaLista citas={citas} setModal={setModal} notificar={notificar} onCambio={recargar} mostrarFecha={dias > 0} />
              </div>
            )}

      <ModalesClinicos modal={modal} setModal={setModal} notificar={notificar} onCambio={recargar} />
    </>
  )
}
