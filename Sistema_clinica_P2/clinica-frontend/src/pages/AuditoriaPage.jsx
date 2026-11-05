import { useState } from 'react'
import { auditoriaService } from '../api/clinicaService'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import { formatoFechaHora, haceCuanto } from '../utils/formato'
import { useDatos } from '../utils/hooks'

const FILTROS = [
  { clave: '', etiqueta: 'Todo' },
  { clave: 'PACIENTE', etiqueta: 'Pacientes' },
  { clave: 'MEDICO', etiqueta: 'Médicos' },
  { clave: 'CITA', etiqueta: 'Citas' },
  { clave: 'CONSULTA', etiqueta: 'Consultas' },
  { clave: 'RECETA', etiqueta: 'Recetas' },
]

const ICONO_MODULO = { PACIENTE: 'users', MEDICO: 'doctor', CITA: 'calendar', CONSULTA: 'stethoscope', RECETA: 'pill' }
const VERBO = {
  CREAR: { texto: 'cread', clase: 'crear' },
  ACTUALIZAR: { texto: 'actualizad', clase: 'actualizar' },
  ELIMINAR: { texto: 'eliminad', clase: 'eliminar' },
}
const FEMENINOS = new Set(['CITA', 'CONSULTA', 'RECETA'])

/** "creado" / "creada" según el género del registro; las recetas eliminadas en realidad se anulan. */
const verbo = (r) => {
  const v = r.modulo === 'RECETA' && r.accion === 'ELIMINAR' ? { texto: 'anulad', clase: 'eliminar' } : VERBO[r.accion]
  return { ...v, texto: v.texto + (FEMENINOS.has(r.modulo) ? 'a' : 'o') }
}

export default function AuditoriaPage() {
  const [filtro, setFiltro] = useState('')
  const { datos: registros, error, recargar } = useDatos(() => auditoriaService.listar(filtro), [filtro])

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Auditoría</h1>
          <p className="texto-suave">Quién cambió qué y cuándo: últimos 200 movimientos</p>
        </div>
      </header>

      <div className="segmentado" role="tablist">
        {FILTROS.map((f) => (
          <button
            key={f.clave} role="tab" aria-selected={filtro === f.clave}
            className={filtro === f.clave ? 'activo' : ''} onClick={() => setFiltro(f.clave)}
          >
            {f.etiqueta}
          </button>
        ))}
      </div>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!registros && !error && <Cargando />}
      {registros?.length === 0 && <Vacio icono="history">No hay movimientos para este filtro.</Vacio>}

      {registros?.length > 0 && (
        <ol className="tarjeta linea-tiempo">
          {registros.map((r) => {
            const v = verbo(r)
            return (
              <li key={r.id}>
                <span className="accion-icono"><Icon name={ICONO_MODULO[r.modulo]} size={16} /></span>
                <div className="evento">
                  <div className="evento-cabecera">
                    <p>
                      <strong>{r.descripcion}</strong>{' '}
                      <span className={`verbo verbo-${v.clase}`}>{v.texto}</span>
                      <span className="texto-suave"> · #{r.registroId}</span>
                    </p>
                    <time dateTime={r.fecha} title={formatoFechaHora(r.fecha)}>{haceCuanto(r.fecha)}</time>
                  </div>
                  {r.detalle && (
                    <ul className="cambios">
                      {r.detalle.split('\n').map((linea, i) => <li key={i}>{linea}</li>)}
                    </ul>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}
