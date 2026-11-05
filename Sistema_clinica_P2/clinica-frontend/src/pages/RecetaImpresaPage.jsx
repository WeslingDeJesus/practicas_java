import { useEffect } from 'react'
import { clinicaService, recetaService } from '../api/clinicaService'
import { ErrorCarga } from '../components/Campo'
import Icon from '../components/Icon'
import { edadTexto, folio, formatoFecha, formatoFechaLarga, nombreCompleto, nombreMedico, sexoTexto } from '../utils/formato'
import { useDatos } from '../utils/hooks'

/** Receta en formato carta, sin menú, lista para imprimir o guardar como PDF. */
export default function RecetaImpresaPage({ id }) {
  const { datos, error } = useDatos(
    () => Promise.all([recetaService.obtener(id), clinicaService.datos()]),
    [id],
  )
  const [receta, clinica] = datos ?? []

  useEffect(() => {
    if (receta) document.title = `Receta ${folio(receta.id)} · ${nombreCompleto(receta.paciente)}`
  }, [receta])

  if (error) return <div className="pagina-impresion"><ErrorCarga mensaje={error} /></div>
  if (!receta) return <div className="pagina-impresion"><p className="texto-suave">Cargando receta…</p></div>

  const { paciente: p, medico: m } = receta

  return (
    <div className="pagina-impresion">
      <div className="barra-impresion no-imprimir">
        <button className="btn btn-secundario" onClick={() => window.close()}>
          <Icon name="x" size={16} /> Cerrar
        </button>
        <p className="texto-suave">Vista previa · tamaño carta</p>
        <button className="btn btn-primario" onClick={() => window.print()} autoFocus>
          <Icon name="printer" size={17} /> Imprimir
        </button>
      </div>

      <article className="hoja-receta">
        <header className="hr-cabecera">
          <span className="hr-logo" aria-hidden="true">+</span>
          <div className="hr-clinica">
            <h1>{clinica.nombre}</h1>
            <p>{clinica.direccion}</p>
            <p>Tel. {clinica.telefono} · {clinica.email}{clinica.rnc ? ` · RNC ${clinica.rnc}` : ''}</p>
          </div>
          <div className="hr-folio">
            <span>Receta médica</span>
            <strong>Nº {folio(receta.id)}</strong>
          </div>
        </header>

        <section className="hr-medico">
          <strong>{nombreMedico(m)}</strong>
          <span>{m.especialidad} · Exequátur {m.exequatur}{m.consultorio ? ` · Consultorio ${m.consultorio}` : ''}</span>
        </section>

        <dl className="hr-paciente">
          <div className="ancho"><dt>Paciente</dt><dd>{nombreCompleto(p)}</dd></div>
          <div><dt>Fecha</dt><dd>{formatoFecha(receta.fecha)}</dd></div>
          <div><dt>Cédula</dt><dd>{p.cedula}</dd></div>
          <div><dt>Edad</dt><dd>{edadTexto(p.edad)}</dd></div>
          <div><dt>Sexo</dt><dd>{sexoTexto(p.sexo)}</dd></div>
          <div className="ancho"><dt>Seguro</dt><dd>{p.seguroMedico ? `${p.seguroMedico}${p.numeroAfiliado ? ` · Afiliado ${p.numeroAfiliado}` : ''}` : 'Privado'}</dd></div>
          {receta.diagnostico && <div className="completo"><dt>Diagnóstico</dt><dd>{receta.diagnostico}</dd></div>}
        </dl>

        {p.alergias && <p className="hr-alergias"><strong>Alergias:</strong> {p.alergias}</p>}

        <div className="hr-rx" aria-hidden="true">℞</div>

        <ol className="hr-medicamentos">
          {receta.medicamentos.map((med, i) => (
            <li key={i}>
              <div className="hr-med-linea">
                <strong>{med.medicamento} {med.dosis}</strong>
                {med.cantidad && <span className="hr-cantidad">Cant.: {med.cantidad}</span>}
              </div>
              <p>
                {med.frecuencia}{med.duracion ? ` durante ${med.duracion}` : ''}.
                {med.indicaciones ? ` ${med.indicaciones}.` : ''}
              </p>
            </li>
          ))}
        </ol>

        {receta.indicaciones && (
          <section className="hr-indicaciones">
            <h2>Indicaciones generales</h2>
            <p>{receta.indicaciones}</p>
          </section>
        )}

        <footer className="hr-pie">
          <p className="hr-legal">
            Emitida el {formatoFechaLarga(receta.fecha)}.<br />
            Válida por 30 días a partir de su emisión.
          </p>
          <div className="hr-firma">
            <span className="hr-linea" />
            <strong>{nombreMedico(m)}</strong>
            <span>{m.especialidad} · Exeq. {m.exequatur}</span>
          </div>
        </footer>
      </article>
    </div>
  )
}
