import { miService } from '../api/servicio'
import { Cargando, ErrorCarga } from '../components/Campo'
import Icon from '../components/Icon'
import RecordAcademico from '../components/RecordAcademico'
import { useDatos } from '../utils/hooks'

export default function CalificacionesPage() {
  const { datos: record, error, recargar } = useDatos(() => miService.record(), [])
  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Calificaciones</h1>
          <p className="texto-suave">Récord de notas publicado por tus docentes · A 90-100 · B 80-89 · C 70-79 · D 60-69 · F &lt; 60 · se aprueba con 70</p>
        </div>
        <button className="btn btn-secundario" onClick={() => window.print()}><Icon name="printer" size={16} /> Imprimir</button>
      </header>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!record && !error && <Cargando />}
      {record && <RecordAcademico record={record} />}
    </>
  )
}
