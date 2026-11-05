import { folio, formatoFechaHora, nombreCompleto, nombreMedico } from '../utils/formato'
import { abrirRecetaImpresa } from '../utils/hooks'
import Icon from './Icon'

/** Resumen de una receta con botón de imprimir (y anular, si se pasa onAnular). */
export default function RecetaTarjeta({ receta: r, mostrarPaciente = false, onAnular }) {
  return (
    <article className="tarjeta receta-tarjeta">
      <header>
        <div>
          <strong>Receta #{folio(r.id)}</strong>
          <span className="texto-suave">{formatoFechaHora(r.fecha)}</span>
        </div>
        <span className="rx" aria-hidden="true">℞</span>
      </header>
      {mostrarPaciente && (
        <a className="enlace" href={`#/pacientes/${r.paciente.id}`}>{nombreCompleto(r.paciente)}</a>
      )}
      <p className="texto-suave">{nombreMedico(r.medico)} · {r.medico.especialidad}</p>
      {r.diagnostico && <p className="texto-chico"><strong>Dx:</strong> {r.diagnostico}</p>}
      <ul className="receta-medicamentos">
        {r.medicamentos.map((m, i) => (
          <li key={i}><strong>{m.medicamento}</strong> {m.dosis} · {m.frecuencia}{m.duracion ? ` · ${m.duracion}` : ''}</li>
        ))}
      </ul>
      <footer>
        {onAnular && <button className="btn-enlace texto-peligro" onClick={() => onAnular(r)}>Anular</button>}
        <button className="btn btn-secundario btn-chico" onClick={() => abrirRecetaImpresa(r.id)}>
          <Icon name="printer" size={15} /> Imprimir
        </button>
      </footer>
    </article>
  )
}
