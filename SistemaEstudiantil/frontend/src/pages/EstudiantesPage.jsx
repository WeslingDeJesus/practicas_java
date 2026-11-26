import { useState } from 'react'
import {
  carreraService, estudianteService, inscripcionService, leerError, periodoService, recintoService,
} from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Credencial from '../components/Credencial'
import Icon from '../components/Icon'
import { Badge } from '../components/Insignias'
import Modal from '../components/Modal'
import RecordAcademico from '../components/RecordAcademico'
import { diasTexto, ESTADOS_ESTUDIANTE, formatoFecha, horario } from '../utils/formato'
import { limpiarNulos, numeroONulo, textoONulo, useDatos, useFormulario, useRetardo } from '../utils/hooks'

function EstudianteForm({ estudiante, onGuardado, onCancelar }) {
  const editando = Boolean(estudiante?.id)
  const { datos: carreras } = useDatos(() => carreraService.listar(), [])
  const { datos: recintos } = useDatos(() => recintoService.listar({ activos: true }), [])
  const { datos: periodos } = useDatos(() => periodoService.listar(), [])
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      matricula: '', cedula: '', nombres: '', apellidos: '', fechaNacimiento: '', sexo: '', email: '', telefono: '',
      direccion: '', carreraId: '', recintoId: '', periodoIngresoId: '', estado: 'ACTIVO', crearCuenta: true,
      ...limpiarNulos(estudiante),
    },
    (f) => {
      const cuerpo = {
        ...f, carreraId: numeroONulo(f.carreraId), recintoId: numeroONulo(f.recintoId),
        periodoIngresoId: numeroONulo(f.periodoIngresoId), fechaNacimiento: textoONulo(f.fechaNacimiento),
      }
      return editando ? estudianteService.actualizar(estudiante.id, cuerpo) : estudianteService.crear(cuerpo)
    },
    onGuardado,
  )
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Nombres *" error={errores.nombres}>{input('nombres', { maxLength: 60, autoFocus: true })}</Campo>
        <Campo label="Apellidos *" error={errores.apellidos}>{input('apellidos', { maxLength: 60 })}</Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Cédula" error={errores.cedula}>{input('cedula', { placeholder: '000-0000000-0', maxLength: 13 })}</Campo>
        <Campo label="Fecha de nacimiento" error={errores.fechaNacimiento}>{input('fechaNacimiento', { type: 'date' })}</Campo>
        <Campo label="Sexo" error={errores.sexo}>
          <select name="sexo" value={form.sexo} onChange={cambiar}><option value="">—</option><option value="F">Femenino</option><option value="M">Masculino</option></select>
        </Campo>
      </div>
      <div className="fila">
        <Campo label="Correo" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
        <Campo label="Teléfono" error={errores.telefono}>{input('telefono', { maxLength: 20, placeholder: '809-000-0000' })}</Campo>
      </div>
      <Campo label="Dirección" error={errores.direccion}>{input('direccion', { maxLength: 200 })}</Campo>
      <p className="form-seccion">Datos académicos</p>
      <div className="fila">
        <Campo label="Carrera *" error={errores.carreraId}>
          <select name="carreraId" value={form.carreraId} onChange={cambiar}>
            <option value="">Elige la carrera</option>
            {carreras?.filter((c) => c.activa).map((c) => <option key={c.id} value={c.id}>{c.codigo} · {c.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Recinto" error={errores.recintoId}>
          <select name="recintoId" value={form.recintoId} onChange={cambiar}>
            <option value="">Sin recinto</option>
            {recintos?.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <div className="fila fila-3">
        <Campo label="Matrícula" error={errores.matricula}>
          {input('matricula', { placeholder: editando ? '' : 'Automática', disabled: editando, maxLength: 9 })}
        </Campo>
        <Campo label="Período de ingreso" error={errores.periodoIngresoId}>
          <select name="periodoIngresoId" value={form.periodoIngresoId} onChange={cambiar}>
            <option value="">{editando ? '—' : 'El período actual'}</option>
            {periodos?.map((p) => <option key={p.id} value={p.id}>{p.codigo}</option>)}
          </select>
        </Campo>
        <Campo label="Estado" error={errores.estado}>
          <select name="estado" value={form.estado} onChange={cambiar}>
            {Object.entries(ESTADOS_ESTUDIANTE).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
          </select>
        </Campo>
      </div>
      {!editando && (
        <label className="interruptor">
          <input type="checkbox" name="crearCuenta" checked={form.crearCuenta} onChange={cambiar} />
          <span className="interruptor-pista" aria-hidden="true" />
          <span><strong>Crear cuenta de acceso</strong><small className="texto-suave">Usuario = matrícula, con contraseña temporal</small></span>
        </label>
      )}
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar estudiante'}</button>
      </footer>
    </form>
  )
}

/** Ficha: datos, cuenta, materias del período y récord. */
function FichaEstudiante({ estudiante, notificar, onEditar, onEliminado }) {
  const [pestana, setPestana] = useState('record')
  const [cuentaNueva, setCuentaNueva] = useState(null)
  const [eliminando, setEliminando] = useState(false)
  const { datos: cuenta, recargar: recargarCuenta } = useDatos(() => estudianteService.cuenta(estudiante.id), [estudiante.id])
  const { datos: record } = useDatos(() => estudianteService.record(estudiante.id), [estudiante.id])
  const { datos: oferta, recargar: recargarOferta } = useDatos(() => estudianteService.oferta(estudiante.id), [estudiante.id])
  const [seccionId, setSeccionId] = useState('')

  const crearCuenta = async () => {
    try {
      setCuentaNueva(await estudianteService.crearCuenta(estudiante.id))
      recargarCuenta()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const inscribir = async () => {
    try {
      await inscripcionService.inscribir(Number(seccionId), estudiante.id)
      notificar('Inscripción registrada')
      setSeccionId('')
      recargarOferta()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const retirar = async (id) => {
    try {
      await inscripcionService.retirar(id)
      notificar('Materia retirada')
      recargarOferta()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const eliminar = async () => {
    try {
      await estudianteService.eliminar(estudiante.id)
      onEliminado()
    } catch (err) {
      setEliminando(false)
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const e = estudiante
  return (
    <div className="form">
      <dl className="detalle-datos rejilla-datos">
        <div className="dato"><dt>Matrícula</dt><dd>{e.matricula}</dd></div>
        <div className="dato"><dt>Cédula</dt><dd>{e.cedula ?? '—'}</dd></div>
        <div className="dato"><dt>Carrera</dt><dd>{e.carreraNombre}</dd></div>
        <div className="dato"><dt>Recinto</dt><dd>{e.recintoNombre ?? '—'}</dd></div>
        <div className="dato"><dt>Ingreso</dt><dd>{e.periodoIngreso ?? '—'}</dd></div>
        <div className="dato"><dt>Estado</dt><dd><Badge mapa={ESTADOS_ESTUDIANTE} valor={e.estado} /></dd></div>
        <div className="dato"><dt>Correo</dt><dd>{e.email ?? '—'}</dd></div>
        <div className="dato"><dt>Teléfono</dt><dd>{e.telefono ?? '—'}</dd></div>
        <div className="dato"><dt>Nacimiento</dt><dd>{formatoFecha(e.fechaNacimiento)}</dd></div>
        <div className="dato"><dt>Cuenta</dt><dd>
          {!cuenta ? '…' : cuenta.existe === false
            ? <button className="btn-enlace" onClick={crearCuenta}>Crear cuenta de acceso</button>
            : <>{cuenta.usuario} {cuenta.bloqueado ? '· bloqueada' : cuenta.activo ? '· activa' : '· inactiva'}</>}
        </dd></div>
      </dl>
      <Credencial cuenta={cuentaNueva} />

      <div className="segmentado sin-margen" role="tablist">
        <button className={pestana === 'record' ? 'activo' : ''} onClick={() => setPestana('record')}>Récord de notas</button>
        <button className={pestana === 'inscripcion' ? 'activo' : ''} onClick={() => setPestana('inscripcion')}>Inscripción {oferta?.periodo?.codigo ?? ''}</button>
      </div>

      {pestana === 'record' && (record ? <RecordAcademico record={record} /> : <Cargando />)}
      {pestana === 'inscripcion' && (!oferta ? <Cargando /> : !oferta.periodo ? <p className="texto-suave">No hay inscripción abierta.</p> : (
        <>
          <ul className="lista-simple">
            {oferta.inscritas.filter((i) => i.estado === 'INSCRITA').map((i) => (
              <li key={i.id} className="fila-lista">
                <div><strong>{i.materiaCodigo}</strong> {i.materiaNombre} · sección {i.numero}<br />
                  <small className="texto-suave">{diasTexto(i.dias)} {horario(i.horaInicio, i.horaFin)} · {i.aulaNombre ?? 'Virtual'}</small></div>
                <button className="btn btn-secundario btn-chico" onClick={() => retirar(i.id)}>Retirar</button>
              </li>
            ))}
            {oferta.inscritas.length === 0 && <li className="texto-suave fila-lista">Sin materias inscritas en {oferta.periodo.codigo}.</li>}
          </ul>
          <div className="fila" style={{ alignItems: 'end' }}>
            <Campo label="Inscribir en sección">
              <select value={seccionId} onChange={(ev) => setSeccionId(ev.target.value)}>
                <option value="">Elige una sección disponible</option>
                {oferta.secciones.filter((s) => !s.inscrito).map((s) => (
                  <option key={s.seccionId} value={s.seccionId} disabled={Boolean(s.prerrequisitosPendientes)}>
                    {s.materiaCodigo}-{s.numero} {s.materiaNombre} · {diasTexto(s.dias)} {horario(s.horaInicio, s.horaFin)}
                    {s.prerrequisitosPendientes ? ` (falta ${s.prerrequisitosPendientes})` : ` · ${s.disponibles} cupos`}
                  </option>
                ))}
              </select>
            </Campo>
            <button className="btn btn-primario" disabled={!seccionId} onClick={inscribir}><Icon name="plus" size={16} /> Inscribir</button>
          </div>
        </>
      ))}

      <footer className="form-acciones">
        <button className="btn btn-secundario texto-peligro" onClick={() => setEliminando(true)}><Icon name="trash" size={15} /> Eliminar</button>
        <button className="btn btn-primario" onClick={onEditar}><Icon name="edit" size={15} /> Editar datos</button>
      </footer>
      {eliminando && (
        <Modal titulo="Eliminar estudiante" onClose={() => setEliminando(false)}>
          <p className="confirmar">¿Eliminar a <strong>{e.nombreCompleto}</strong>? Solo es posible si no tiene historial académico; si lo tiene, cambia su estado a Inactivo o Retirado.</p>
          <BotonesConfirmar onCancelar={() => setEliminando(false)} onConfirmar={eliminar} />
        </Modal>
      )}
    </div>
  )
}

export default function EstudiantesPage({ notificar }) {
  const [buscar, setBuscar] = useState('')
  const [carreraId, setCarreraId] = useState('')
  const [estado, setEstado] = useState('')
  const q = useRetardo(buscar)
  const { datos: carreras } = useDatos(() => carreraService.listar(), [])
  const { datos: estudiantes, error, recargar } = useDatos(() => estudianteService.listar({ buscar: q, carreraId, estado }), [q, carreraId, estado])
  const [editando, setEditando] = useState(null)
  const [ficha, setFicha] = useState(null)
  const [creado, setCreado] = useState(null)

  return (
    <>
      <header className="cabecera">
        <div><h1>Estudiantes</h1><p className="texto-suave">{estudiantes ? `${estudiantes.length} estudiantes` : 'Fichas, cuentas de acceso y récord académico'}</p></div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="userPlus" size={17} /> Nuevo estudiante</button>
      </header>
      <div className="barra-filtros">
        <Buscador valor={buscar} onCambio={setBuscar} placeholder="Buscar por nombre, matrícula, cédula o correo…" />
        <select value={carreraId} onChange={(e) => setCarreraId(e.target.value)} aria-label="Carrera">
          <option value="">Todas las carreras</option>
          {carreras?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado">
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS_ESTUDIANTE).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
        </select>
      </div>

      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!estudiantes && !error && <Cargando />}
      {estudiantes?.length === 0 && <Vacio icono="users">No hay estudiantes con esos filtros.</Vacio>}
      {estudiantes?.length > 0 && (
        <section className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead><tr><th>Estudiante</th><th>Matrícula</th><th>Carrera</th><th>Recinto</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {estudiantes.map((e) => (
                <tr key={e.id} className="fila-clic" onClick={() => setFicha(e)}>
                  <td><strong>{e.apellidos}, {e.nombres}</strong><br /><small className="texto-suave">{e.email ?? '—'}</small></td>
                  <td className="tabular">{e.matricula}</td>
                  <td>{e.carreraCodigo}<br /><small className="texto-suave">{e.carreraNombre}</small></td>
                  <td>{e.recintoNombre ?? '—'}</td>
                  <td><Badge mapa={ESTADOS_ESTUDIANTE} valor={e.estado} /></td>
                  <td className="acciones"><button className="btn-icono" onClick={(ev) => { ev.stopPropagation(); setEditando(e) }} aria-label={`Editar ${e.nombreCompleto}`}><Icon name="edit" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {editando && (
        <Modal titulo={editando.id ? 'Editar estudiante' : 'Nuevo estudiante'} ancho="grande" onClose={() => setEditando(null)}>
          <EstudianteForm estudiante={editando} onCancelar={() => setEditando(null)} onGuardado={(r) => {
            const nuevo = !editando.id
            setEditando(null)
            recargar()
            if (nuevo) setCreado(r)
            else { notificar('Estudiante actualizado'); if (ficha) setFicha(r) }
          }} />
        </Modal>
      )}
      {creado && (
        <Modal titulo="Estudiante registrado" subtitulo={`${creado.estudiante.nombreCompleto} · matrícula ${creado.estudiante.matricula}`} onClose={() => setCreado(null)}>
          <Credencial cuenta={creado.cuenta} aviso={creado.avisoCuenta} />
          <footer className="form-acciones"><button className="btn btn-primario" onClick={() => setCreado(null)}>Listo</button></footer>
        </Modal>
      )}
      {ficha && !editando && (
        <Modal titulo={ficha.nombreCompleto} subtitulo={`${ficha.matricula} · ${ficha.carreraNombre}`} ancho="grande" onClose={() => setFicha(null)}>
          <FichaEstudiante estudiante={ficha} notificar={notificar} onEditar={() => setEditando(ficha)}
            onEliminado={() => { setFicha(null); notificar('Estudiante eliminado'); recargar() }} />
        </Modal>
      )}
    </>
  )
}
