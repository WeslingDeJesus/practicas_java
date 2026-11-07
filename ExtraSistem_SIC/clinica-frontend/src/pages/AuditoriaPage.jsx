import { useState } from 'react'
import { auditoriaService } from '../api/servicio'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import { formatoFechaHora, haceCuanto } from '../utils/formato'
import { useDatos } from '../utils/hooks'

const FILTROS = [
  { clave: '', etiqueta: 'Todo' },
  { clave: 'HORA_EXTRA', etiqueta: 'Horas extra' },
  { clave: 'EMPLEADO', etiqueta: 'Empleados' },
  { clave: 'DEPARTAMENTO', etiqueta: 'Departamentos' },
  { clave: 'PERIODO', etiqueta: 'Nómina' },
  { clave: 'USUARIO', etiqueta: 'Usuarios' },
  { clave: 'SESION', etiqueta: 'Accesos' },
  { clave: 'CONFIGURACION', etiqueta: 'Configuración' },
  { clave: 'FERIADO', etiqueta: 'Feriados' },
]

const ICONO_MODULO = {
  HORA_EXTRA: 'clock', EMPLEADO: 'users', DEPARTAMENTO: 'building', PERIODO: 'wallet', USUARIO: 'userCog',
  SESION: 'lock', CONFIGURACION: 'settings', FERIADO: 'calendar',
}
const VERBO = {
  CREAR: { texto: 'creado', clase: 'crear' },
  ACTUALIZAR: { texto: 'actualizado', clase: 'actualizar' },
  ELIMINAR: { texto: 'eliminado / anulado', clase: 'eliminar' },
  APROBAR: { texto: 'aprobado', clase: 'crear' },
  RECHAZAR: { texto: 'rechazado', clase: 'eliminar' },
  CERRAR: { texto: 'cerrado', clase: 'actualizar' },
  REABRIR: { texto: 'reabierto', clase: 'actualizar' },
  ACCESO: { texto: 'acceso', clase: 'actualizar' },
}

export default function AuditoriaPage() {
  const [filtro, setFiltro] = useState('')
  const { datos: registros, error, recargar } = useDatos(() => auditoriaService.listar(filtro), [filtro])

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Auditoría</h1>
          <p className="texto-suave">Quién hizo qué y cuándo: últimos 300 movimientos</p>
        </div>
      </header>

      <div className="segmentado" role="tablist">
        {FILTROS.map((f) => (
          <button key={f.clave} role="tab" aria-selected={filtro === f.clave} className={filtro === f.clave ? 'activo' : ''} onClick={() => setFiltro(f.clave)}>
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
            const v = VERBO[r.accion]
            return (
              <li key={r.id}>
                <span className="accion-icono"><Icon name={ICONO_MODULO[r.modulo]} size={16} /></span>
                <div className="evento">
                  <div className="evento-cabecera">
                    <p>
                      <strong>{r.descripcion}</strong>{' '}
                      <span className={`verbo verbo-${v.clase}`}>{v.texto}</span>
                      {r.registroId != null && <span className="texto-suave"> · #{r.registroId}</span>}
                      <span className="texto-suave"> · por @{r.usuario ?? 'sistema'}</span>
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
