import { useState } from 'react'
import { leerError, periodoService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import { Badge } from '../components/Insignias'
import Modal from '../components/Modal'
import { ESTADOS_PERIODO, formatoFecha } from '../utils/formato'
import { limpiarNulos, numeroONulo, textoONulo, useDatos, useFormulario } from '../utils/hooks'

function PeriodoForm({ periodo, onGuardado, onCancelar }) {
  const editando = Boolean(periodo?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      codigo: '', nombre: '', fechaInicio: '', fechaFin: '', inicioInscripcion: '', finInscripcion: '',
      fechaLimiteRetiro: '', estado: 'PLANIFICADO', maxCreditos: 24, ...limpiarNulos(periodo),
    },
    (f) => {
      const cuerpo = {
        ...f, maxCreditos: numeroONulo(f.maxCreditos), fechaInicio: textoONulo(f.fechaInicio), fechaFin: textoONulo(f.fechaFin),
        inicioInscripcion: textoONulo(f.inicioInscripcion), finInscripcion: textoONulo(f.finInscripcion),
        fechaLimiteRetiro: textoONulo(f.fechaLimiteRetiro),
      }
      return editando ? periodoService.actualizar(periodo.id, cuerpo) : periodoService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const fecha = (name, label) => (
    <Campo label={label} error={errores[name]}><input type="date" name={name} value={form[name]} onChange={cambiar} /></Campo>
  )
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Código *" error={errores.codigo}><input name="codigo" value={form.codigo} onChange={cambiar} maxLength={10} placeholder="2027-2" autoFocus /></Campo>
        <Campo label="Nombre *" error={errores.nombre}><input name="nombre" value={form.nombre} onChange={cambiar} maxLength={60} placeholder="Mayo - Agosto 2027" /></Campo>
      </div>
      <div className="fila">{fecha('fechaInicio', 'Inicio de clases *')}{fecha('fechaFin', 'Fin del período *')}</div>
      <div className="fila">{fecha('inicioInscripcion', 'Apertura de inscripción')}{fecha('finInscripcion', 'Cierre de inscripción')}</div>
      <div className="fila fila-3">
        {fecha('fechaLimiteRetiro', 'Límite de retiro')}
        <Campo label="Máximo de créditos" error={errores.maxCreditos}><input type="number" name="maxCreditos" min={1} max={40} value={form.maxCreditos} onChange={cambiar} /></Campo>
        <Campo label="Estado" error={errores.estado}>
          <select name="estado" value={form.estado} onChange={cambiar}>
            {Object.entries(ESTADOS_PERIODO).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
          </select>
        </Campo>
      </div>
      <p className="texto-suave texto-chico">Los estudiantes solo pueden inscribirse cuando el estado es «Inscripción abierta». Con el período «En curso» solo administración puede inscribir.</p>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear período'}</button>
      </footer>
    </form>
  )
}

export default function PeriodosPage({ notificar }) {
  const { datos: periodos, error, recargar } = useDatos(() => periodoService.listar(), [])
  const [editando, setEditando] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)

  const marcarActual = async (p) => {
    try {
      await periodoService.marcarActual(p.id)
      notificar(`${p.codigo} es ahora el período actual`)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const eliminar = async () => {
    try {
      await periodoService.eliminar(porEliminar.id)
      notificar('Período eliminado')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorEliminar(null)
    }
  }

  return (
    <>
      <header className="cabecera">
        <div><h1>Períodos académicos</h1><p className="texto-suave">Cuatrimestres, ventanas de inscripción y retiro</p></div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="plus" size={17} /> Nuevo período</button>
      </header>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!periodos && !error && <Cargando />}
      {periodos?.length === 0 && <Vacio icono="calendar">Aún no hay períodos.</Vacio>}
      {periodos?.length > 0 && (
        <section className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Período</th><th>Clases</th><th>Inscripción</th><th>Límite de retiro</th><th className="num">Secciones</th><th className="num">Inscripciones</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {periodos.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.codigo}</strong> {p.actual && <span className="chip">Actual</span>}<br /><small className="texto-suave">{p.nombre}</small></td>
                  <td>{formatoFecha(p.fechaInicio)}<br /><small className="texto-suave">al {formatoFecha(p.fechaFin)}</small></td>
                  <td>{formatoFecha(p.inicioInscripcion)}<br /><small className="texto-suave">al {formatoFecha(p.finInscripcion)}</small></td>
                  <td>{formatoFecha(p.fechaLimiteRetiro)}</td>
                  <td className="num">{p.secciones}</td>
                  <td className="num">{p.inscripciones}</td>
                  <td><Badge mapa={ESTADOS_PERIODO} valor={p.estado} /></td>
                  <td className="acciones">
                    {!p.actual && <button className="btn-icono" onClick={() => marcarActual(p)} title="Marcar como período actual" aria-label={`Marcar ${p.codigo} como actual`}><Icon name="star" size={16} /></button>}
                    <button className="btn-icono" onClick={() => setEditando(p)} aria-label={`Editar ${p.codigo}`}><Icon name="edit" size={16} /></button>
                    <button className="btn-icono peligro" onClick={() => setPorEliminar(p)} aria-label={`Eliminar ${p.codigo}`}><Icon name="trash" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {editando && (
        <Modal titulo={editando.id ? `Editar ${editando.codigo}` : 'Nuevo período'} onClose={() => setEditando(null)}>
          <PeriodoForm periodo={editando} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Período actualizado' : 'Período creado'); recargar() }} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar período" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.codigo}</strong>? Solo es posible si no tiene secciones.</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
