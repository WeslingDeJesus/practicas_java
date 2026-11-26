import { useState } from 'react'
import { aulaService, docenteService, leerError, materiaService, periodoService, recintoService, seccionService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import { Badge } from '../components/Insignias'
import ListaClase from '../components/ListaClase'
import Modal from '../components/Modal'
import { DIAS, diasTexto, ESTADOS_SECCION, horario, MODALIDADES, TIPOS_AULA } from '../utils/formato'
import { horaInput, limpiarNulos, numeroONulo, useDatos, useFormulario, useRetardo } from '../utils/hooks'

function SeccionForm({ seccion, periodoPorDefecto, onGuardado, onCancelar }) {
  const editando = Boolean(seccion?.id)
  const { datos: materias } = useDatos(() => materiaService.listar(), [])
  const { datos: periodos } = useDatos(() => periodoService.listar(), [])
  const { datos: docentes } = useDatos(() => docenteService.listar({ activos: true }), [])
  const { datos: recintos } = useDatos(() => recintoService.listar({ activos: true }), [])
  const { form, cambiar, asignar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      materiaId: '', periodoId: periodoPorDefecto ?? '', docenteId: '', numero: '', modalidad: 'PRESENCIAL', recintoId: '', aulaId: '',
      dias: '', cupo: 30, estado: 'ABIERTA', ...limpiarNulos(seccion),
      horaInicio: horaInput(seccion?.horaInicio) || '08:00', horaFin: horaInput(seccion?.horaFin) || '10:00',
    },
    (f) => {
      const cuerpo = {
        ...f, materiaId: numeroONulo(f.materiaId), periodoId: numeroONulo(f.periodoId), docenteId: numeroONulo(f.docenteId),
        aulaId: f.modalidad === 'VIRTUAL' ? null : numeroONulo(f.aulaId), cupo: numeroONulo(f.cupo),
      }
      return editando ? seccionService.actualizar(seccion.id, cuerpo) : seccionService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const { datos: aulas } = useDatos(
    () => (form.recintoId ? aulaService.listar({ recintoId: form.recintoId, activas: true }) : Promise.resolve([])), [form.recintoId])
  const dias = form.dias ? form.dias.split(',') : []
  const alternarDia = (d) => {
    const nuevos = dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d]
    asignar('dias', DIAS.map((x) => x.id).filter((x) => nuevos.includes(x)).join(','))
  }
  const virtual = form.modalidad === 'VIRTUAL'

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Materia *" error={errores.materiaId}>
          <select name="materiaId" value={form.materiaId} onChange={cambiar} autoFocus>
            <option value="">Elige la materia</option>
            {materias?.filter((m) => m.activa).map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Período *" error={errores.periodoId}>
          <select name="periodoId" value={form.periodoId} onChange={cambiar}>
            <option value="">Elige el período</option>
            {periodos?.filter((p) => p.estado !== 'CERRADO').map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Docente" error={errores.docenteId}>
          <select name="docenteId" value={form.docenteId} onChange={cambiar}>
            <option value="">Por asignar</option>
            {docentes?.map((d) => <option key={d.id} value={d.id}>{d.apellidos}, {d.nombres}</option>)}
          </select>
        </Campo>
        <Campo label="Número" error={errores.numero}><input name="numero" value={form.numero} onChange={cambiar} maxLength={4} placeholder="Automático" /></Campo>
        <Campo label="Modalidad" error={errores.modalidad}>
          <select name="modalidad" value={form.modalidad} onChange={cambiar}>
            {Object.entries(MODALIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Campo>
      </div>
      {!virtual && (
        <div className="fila">
          <Campo label="Recinto">
            <select name="recintoId" value={form.recintoId} onChange={(e) => { cambiar(e); asignar('aulaId', '') }}>
              <option value="">Elige el recinto</option>
              {recintos?.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </select>
          </Campo>
          <Campo label="Aula *" error={errores.aulaId}>
            <select name="aulaId" value={form.aulaId} onChange={cambiar} disabled={!form.recintoId}>
              <option value="">{form.recintoId ? 'Elige el aula' : 'Primero elige el recinto'}</option>
              {aulas?.map((a) => <option key={a.id} value={a.id}>{a.codigo} · {a.nombre} ({TIPOS_AULA[a.tipo]}, {a.capacidad} puestos)</option>)}
            </select>
          </Campo>
        </div>
      )}
      <Campo label="Días *" error={errores.dias}>
        <div className="segmentado sin-margen" role="group" aria-label="Días">
          {DIAS.map((d) => <button type="button" key={d.id} className={dias.includes(d.id) ? 'activo' : ''} onClick={() => alternarDia(d.id)} aria-pressed={dias.includes(d.id)}>{d.corto}</button>)}
        </div>
      </Campo>
      <div className="fila fila-4">
        <Campo label="Hora de inicio *" error={errores.horaInicio}><input type="time" name="horaInicio" value={form.horaInicio} onChange={cambiar} /></Campo>
        <Campo label="Hora de fin *" error={errores.horaFin}><input type="time" name="horaFin" value={form.horaFin} onChange={cambiar} /></Campo>
        <Campo label="Cupo *" error={errores.cupo}><input type="number" name="cupo" min={1} max={200} value={form.cupo} onChange={cambiar} /></Campo>
        <Campo label="Estado" error={errores.estado}>
          <select name="estado" value={form.estado} onChange={cambiar}>
            {Object.entries(ESTADOS_SECCION).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
          </select>
        </Campo>
      </div>
      <p className="texto-suave texto-chico">El sistema valida que el docente y el aula no tengan otra clase a la misma hora y que el cupo no supere la capacidad del aula.</p>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear sección'}</button>
      </footer>
    </form>
  )
}

export default function SeccionesPage({ notificar }) {
  const { datos: periodos } = useDatos(() => periodoService.listar(), [])
  const [periodoId, setPeriodoId] = useState('')
  const [buscar, setBuscar] = useState('')
  const q = useRetardo(buscar)
  const elegido = periodoId || periodos?.find((p) => p.actual)?.id
  const { datos: secciones, error, recargar } = useDatos(
    () => (elegido ? seccionService.listar({ periodoId: elegido, buscar: q }) : Promise.resolve(null)), [elegido, q])
  const [editando, setEditando] = useState(null)
  const [lista, setLista] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)

  const eliminar = async () => {
    try {
      await seccionService.eliminar(porEliminar.id)
      notificar('Sección eliminada')
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorEliminar(null)
    }
  }
  /** El formulario usa recintoId para cargar las aulas. */
  const editar = (s) => setEditando({ ...s, recintoId: s.recintoId ?? '' })

  return (
    <>
      <header className="cabecera">
        <div><h1>Secciones</h1><p className="texto-suave">Oferta académica por período: docente, aula y horario</p></div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="plus" size={17} /> Nueva sección</button>
      </header>
      <div className="barra-filtros">
        <select value={elegido ?? ''} onChange={(e) => setPeriodoId(e.target.value)} aria-label="Período">
          {periodos?.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}{p.actual ? ' (actual)' : ''}</option>)}
        </select>
        <Buscador valor={buscar} onCambio={setBuscar} placeholder="Buscar materia o docente…" />
      </div>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!secciones && !error && <Cargando />}
      {secciones?.length === 0 && <Vacio icono="list">No hay secciones en este período.</Vacio>}
      {secciones?.length > 0 && (
        <section className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Sección</th><th>Docente</th><th>Horario</th><th>Lugar</th><th className="num">Inscritos</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {secciones.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.materiaCodigo}-{s.numero}</strong><br /><small className="texto-suave">{s.materiaNombre} · {s.creditos} cr.</small></td>
                  <td>{s.docenteNombre ?? <span className="texto-suave">Por asignar</span>}</td>
                  <td>{diasTexto(s.dias)}<br /><small className="texto-suave">{horario(s.horaInicio, s.horaFin)}</small></td>
                  <td>{s.aulaNombre ?? MODALIDADES[s.modalidad]}<br /><small className="texto-suave">{s.recintoNombre}</small></td>
                  <td className="num">{s.inscritos}/{s.cupo}</td>
                  <td><Badge mapa={ESTADOS_SECCION} valor={s.estado} /></td>
                  <td className="acciones">
                    <button className="btn-icono" onClick={() => setLista(s)} title="Lista y calificaciones" aria-label={`Lista de ${s.materiaCodigo}-${s.numero}`}><Icon name="users" size={16} /></button>
                    <button className="btn-icono" onClick={() => editar(s)} aria-label={`Editar ${s.materiaCodigo}-${s.numero}`}><Icon name="edit" size={16} /></button>
                    <button className="btn-icono peligro" onClick={() => setPorEliminar(s)} aria-label={`Eliminar ${s.materiaCodigo}-${s.numero}`}><Icon name="trash" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {editando && (
        <Modal titulo={editando.id ? `Editar ${editando.materiaCodigo}-${editando.numero}` : 'Nueva sección'} ancho="grande" onClose={() => setEditando(null)}>
          <SeccionForm seccion={editando} periodoPorDefecto={elegido} onCancelar={() => setEditando(null)}
            onGuardado={(_, edit) => { setEditando(null); notificar(edit ? 'Sección actualizada' : 'Sección creada'); recargar() }} />
        </Modal>
      )}
      {lista && (
        <Modal titulo={`${lista.materiaCodigo}-${lista.numero} · ${lista.materiaNombre}`} subtitulo={`${lista.periodoCodigo} · ${lista.docenteNombre ?? 'Sin docente'}`}
          ancho="grande" onClose={() => { setLista(null); recargar() }}>
          <ListaClase seccion={lista} notificar={notificar} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar sección" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar <strong>{porEliminar.materiaCodigo}-{porEliminar.numero}</strong>? Si tiene estudiantes, cámbiala a «Cancelada».</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
