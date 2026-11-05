import { useState } from 'react'
import { pacienteService } from '../api/clinicaService'
import AgendaLista from '../components/AgendaLista'
import { Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import ModalesClinicos from '../components/ModalesClinicos'
import RecetaTarjeta from '../components/RecetaTarjeta'
import {
  edadTexto, fechaISO, folio, formatoFecha, formatoFechaHora, formatoHora, imc, iniciales,
  nombreCompleto, nombreMedico, sexoTexto,
} from '../utils/formato'
import { abrirRecetaImpresa, useDatos } from '../utils/hooks'

const PESTANAS = [
  { clave: 'consultas', etiqueta: 'Historial clínico' },
  { clave: 'recetas', etiqueta: 'Recetas' },
  { clave: 'citas', etiqueta: 'Citas' },
]

export default function ExpedientePage({ id, notificar }) {
  const { datos: h, error, recargar } = useDatos(() => pacienteService.historial(id), [id])
  const [pestana, setPestana] = useState('consultas')
  const [modal, setModal] = useState(null)

  if (error) return <><Volver /><ErrorCarga mensaje={error} onReintentar={recargar} /></>
  if (!h) return <><Volver /><Cargando /></>

  const p = h.paciente
  const recetasDe = (consultaId) => h.recetas.filter((r) => r.consultaId === consultaId)
  const ultima = h.consultas[0]
  const proxima = [...h.citas].reverse().find((c) => (c.estado === 'PROGRAMADA' || c.estado === 'CONFIRMADA') && c.fechaHora >= fechaISO())

  return (
    <>
      <Volver />

      <section className="tarjeta ficha">
        <div className="ficha-cabecera">
          <span className="avatar avatar-grande">{iniciales(p)}</span>
          <div className="ficha-nombre">
            <h1>{nombreCompleto(p)}</h1>
            <p className="texto-suave">
              {p.cedula} · {edadTexto(p.edad)} · {sexoTexto(p.sexo)} · Paciente desde {formatoFecha(p.fechaRegistro)}
            </p>
          </div>
          <div className="ficha-acciones">
            <button className="btn btn-secundario" onClick={() => setModal({ tipo: 'paciente', paciente: p })}>
              <Icon name="edit" size={16} /> Editar
            </button>
            <button className="btn btn-secundario" onClick={() => setModal({ tipo: 'cita', cita: { pacienteId: p.id } })}>
              <Icon name="calendar" size={16} /> Agendar cita
            </button>
            <button className="btn btn-primario" onClick={() => setModal({ tipo: 'consulta', paciente: p })}>
              <Icon name="stethoscope" size={16} /> Nueva consulta
            </button>
          </div>
        </div>

        {p.alergias && (
          <p className="aviso-alergia grande"><Icon name="alert" size={16} /> <strong>Alergias:</strong> {p.alergias}</p>
        )}

        <dl className="ficha-datos">
          <Dato icono="droplet" etiqueta="Tipo de sangre" valor={p.tipoSangre} />
          <Dato icono="shield" etiqueta="Seguro médico" valor={p.seguroMedico ? `${p.seguroMedico}${p.numeroAfiliado ? ` · ${p.numeroAfiliado}` : ''}` : 'Privado'} />
          <Dato icono="phone" etiqueta="Contacto" valor={[p.telefono, p.email].filter(Boolean).join(' · ')} />
          <Dato icono="home" etiqueta="Dirección" valor={p.direccion} />
          <Dato icono="activity" etiqueta="Última consulta" valor={ultima ? `${formatoFecha(ultima.fecha)} · ${ultima.diagnostico}` : null} />
          <Dato icono="clock" etiqueta="Próxima cita" valor={proxima ? `${formatoFecha(proxima.fechaHora)}, ${formatoHora(proxima.fechaHora)} · ${nombreMedico(proxima.medico)}` : null} />
        </dl>
        {p.antecedentes && (
          <div className="ficha-antecedentes">
            <span className="texto-suave">Antecedentes</span>
            <p>{p.antecedentes}</p>
          </div>
        )}
      </section>

      <div className="segmentado" role="tablist">
        {PESTANAS.map((t) => (
          <button key={t.clave} role="tab" aria-selected={pestana === t.clave}
            className={pestana === t.clave ? 'activo' : ''} onClick={() => setPestana(t.clave)}>
            {t.etiqueta} <span className="contador">{h[t.clave].length}</span>
          </button>
        ))}
      </div>

      {pestana === 'consultas' && (
        h.consultas.length === 0
          ? <Vacio icono="stethoscope">Este paciente aún no tiene consultas registradas.</Vacio>
          : (
            <ol className="tarjeta linea-tiempo">
              {h.consultas.map((c) => (
                <li key={c.id}>
                  <span className="accion-icono"><Icon name="stethoscope" size={16} /></span>
                  <ConsultaDetalle
                    consulta={c} recetas={recetasDe(c.id)}
                    onEditar={() => setModal({ tipo: 'consulta', consulta: c })}
                    onReceta={() => setModal({ tipo: 'receta', consulta: c })}
                  />
                </li>
              ))}
            </ol>
          )
      )}

      {pestana === 'recetas' && (
        <>
          <button className="btn btn-secundario btn-agregar" onClick={() => setModal({ tipo: 'receta', paciente: p })}>
            <Icon name="plus" size={16} /> Emitir receta sin consulta
          </button>
          {h.recetas.length === 0
            ? <Vacio icono="pill">Este paciente no tiene recetas.</Vacio>
            : <div className="rejilla-recetas">{h.recetas.map((r) => <RecetaTarjeta key={r.id} receta={r} />)}</div>}
        </>
      )}

      {pestana === 'citas' && (
        h.citas.length === 0
          ? <Vacio icono="calendar">Este paciente no tiene citas.</Vacio>
          : (
            <div className="tarjeta panel">
              <AgendaLista citas={h.citas} setModal={setModal} notificar={notificar} onCambio={recargar} mostrarFecha />
            </div>
          )
      )}

      <ModalesClinicos modal={modal} setModal={setModal} notificar={notificar} onCambio={recargar} />
    </>
  )
}

function Volver() {
  return <a className="volver" href="#/pacientes"><Icon name="arrowLeft" size={16} /> Pacientes</a>
}

function Dato({ icono, etiqueta, valor }) {
  return (
    <div className="dato">
      <dt><Icon name={icono} size={14} /> {etiqueta}</dt>
      <dd>{valor || <span className="texto-suave">—</span>}</dd>
    </div>
  )
}

function ConsultaDetalle({ consulta: c, recetas, onEditar, onReceta }) {
  const indice = imc(c.pesoKg, c.alturaCm)
  const vitales = [
    c.presionArterial && ['PA', `${c.presionArterial} mmHg`],
    c.temperatura && ['Temp.', `${c.temperatura} °C`],
    c.frecuenciaCardiaca && ['Pulso', `${c.frecuenciaCardiaca} lpm`],
    c.pesoKg && ['Peso', `${c.pesoKg} kg`],
    c.alturaCm && ['Altura', `${c.alturaCm} cm`],
    indice && ['IMC', indice],
  ].filter(Boolean)

  const secciones = [
    ['Síntomas', c.sintomas], ['Examen físico', c.examenFisico],
    ['Tratamiento', c.tratamiento], ['Observaciones', c.observaciones],
  ].filter(([, v]) => v)

  return (
    <div className="evento">
      <div className="evento-cabecera">
        <p>
          <strong>{c.motivo}</strong>
          <span className="texto-suave"> · {nombreMedico(c.medico)}, {c.medico.especialidad}</span>
        </p>
        <time dateTime={c.fecha}>{formatoFechaHora(c.fecha)}</time>
      </div>
      <p className="diagnostico"><span>Diagnóstico</span> {c.diagnostico}</p>
      {vitales.length > 0 && (
        <ul className="vitales">
          {vitales.map(([k, v]) => <li key={k}><span>{k}</span> {v}</li>)}
        </ul>
      )}
      {secciones.length > 0 && (
        <dl className="consulta-notas">
          {secciones.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}
      <div className="evento-acciones">
        {recetas.map((r) => (
          <button key={r.id} className="chip chip-accion" onClick={() => abrirRecetaImpresa(r.id)} title="Imprimir receta">
            <Icon name="printer" size={13} /> Receta #{folio(r.id)}
          </button>
        ))}
        <button className="btn-enlace" onClick={onReceta}>+ Emitir receta</button>
        <button className="btn-enlace" onClick={onEditar}>Editar consulta</button>
      </div>
    </div>
  )
}
