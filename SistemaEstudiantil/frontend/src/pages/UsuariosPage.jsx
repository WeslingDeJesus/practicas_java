import { useState } from 'react'
import { docenteService, estudianteService, leerError, usuarioService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Credencial from '../components/Credencial'
import Icon from '../components/Icon'
import { RolChip } from '../components/Insignias'
import Modal from '../components/Modal'
import { formatoFechaHora, haceCuanto, ROLES } from '../utils/formato'
import { limpiarNulos, numeroONulo, useDatos, useFormulario, useRetardo, useSesion } from '../utils/hooks'

const EVENTOS = {
  LOGIN_OK: 'Inicio de sesión', LOGIN_FALLIDO: 'Intento fallido', BLOQUEO: 'Cuenta bloqueada',
  CAMBIO_PASSWORD: 'Cambio de contraseña', RESTABLECIMIENTO: 'Contraseña restablecida', DESBLOQUEO: 'Desbloqueo',
}

function UsuarioForm({ usuario, onGuardado, onCancelar }) {
  const editando = Boolean(usuario?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { usuario: '', nombre: '', email: '', rol: 'ADMIN', referenciaId: '', activo: true, password: '', ...limpiarNulos(usuario) },
    (f) => {
      const cuerpo = { ...f, referenciaId: numeroONulo(f.referenciaId), password: f.password || null }
      return editando ? usuarioService.actualizar(usuario.id, cuerpo) : usuarioService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const { datos: personas } = useDatos(() => (form.rol === 'ESTUDIANTE' ? estudianteService.listar()
    : form.rol === 'DOCENTE' ? docenteService.listar() : Promise.resolve([])), [form.rol])
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Usuario *" error={errores.usuario}>{input('usuario', { maxLength: 40, disabled: editando, autoFocus: !editando, autoCapitalize: 'none' })}</Campo>
        <Campo label="Rol *" error={errores.rol}>
          <select name="rol" value={form.rol} onChange={cambiar}>
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
          </select>
        </Campo>
      </div>
      {form.rol !== 'ADMIN' && (
        <Campo label={form.rol === 'ESTUDIANTE' ? 'Estudiante vinculado *' : 'Docente vinculado *'} error={errores.referenciaId}>
          <select name="referenciaId" value={form.referenciaId} onChange={cambiar}>
            <option value="">Elige la ficha</option>
            {personas?.map((p) => <option key={p.id} value={p.id}>{p.nombreCompleto} · {p.matricula ?? p.codigo}</option>)}
          </select>
        </Campo>
      )}
      <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 120 })}</Campo>
      <Campo label="Correo" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
      {!editando && <Campo label="Contraseña" error={errores.password}>{input('password', { type: 'password', placeholder: 'Vacío = contraseña temporal generada', autoComplete: 'new-password' })}</Campo>}
      {editando && (
        <label className="interruptor">
          <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
          <span className="interruptor-pista" aria-hidden="true" /><span><strong>Cuenta activa</strong></span>
        </label>
      )}
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear usuario'}</button>
      </footer>
    </form>
  )
}

function Bitacora() {
  const { datos: accesos, error, recargar } = useDatos(() => usuarioService.accesos(200), [])
  if (error) return <ErrorCarga mensaje={error} onReintentar={recargar} />
  if (!accesos) return <Cargando />
  return (
    <section className="tarjeta tabla-contenedor">
      <table className="tabla">
        <thead><tr><th>Fecha</th><th>Usuario</th><th>Evento</th><th>Detalle</th><th>IP</th></tr></thead>
        <tbody>
          {accesos.map((a) => (
            <tr key={a.id}>
              <td title={formatoFechaHora(a.fecha)}>{haceCuanto(a.fecha)}</td>
              <td><strong>{a.usuario}</strong><br /><small className="texto-suave">{a.nombre ?? '—'}</small></td>
              <td><span className={`badge ${a.evento === 'LOGIN_OK' ? 'estado-aprobada' : a.evento === 'LOGIN_FALLIDO' || a.evento === 'BLOQUEO' ? 'estado-rechazada' : 'estado-pendiente'}`}>{EVENTOS[a.evento]}</span></td>
              <td>{a.detalle ?? '—'}</td>
              <td className="tabular texto-suave">{a.ip}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default function UsuariosPage({ notificar }) {
  const { usuario: yo } = useSesion()
  const [pestana, setPestana] = useState('cuentas')
  const [buscar, setBuscar] = useState('')
  const [rol, setRol] = useState('')
  const q = useRetardo(buscar)
  const { datos: usuarios, error, recargar } = useDatos(() => usuarioService.listar({ buscar: q, rol }), [q, rol])
  const { datos: resumen } = useDatos(() => usuarioService.resumen(), [usuarios])
  const [editando, setEditando] = useState(null)
  const [credencial, setCredencial] = useState(null)
  const [porEliminar, setPorEliminar] = useState(null)

  const accion = async (fn, exito) => {
    try {
      const r = await fn()
      if (exito) notificar(exito)
      recargar()
      return r
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
      return null
    }
  }
  const restablecer = async (u) => {
    const r = await accion(() => usuarioService.restablecerPassword(u.id))
    if (r) setCredencial({ titulo: u.nombre, cuenta: { usuario: u.usuario, passwordTemporal: r.passwordTemporal } })
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Usuarios</h1>
          <p className="texto-suave">{resumen ? `${resumen.estudiantes} estudiantes · ${resumen.docentes} docentes · ${resumen.administradores} administradores · ${resumen.bloqueados} bloqueados` : 'Cuentas de acceso al portal'}</p>
        </div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="userPlus" size={17} /> Nuevo usuario</button>
      </header>
      <div className="segmentado" role="tablist">
        <button className={pestana === 'cuentas' ? 'activo' : ''} onClick={() => setPestana('cuentas')}>Cuentas</button>
        <button className={pestana === 'bitacora' ? 'activo' : ''} onClick={() => setPestana('bitacora')}>Bitácora de accesos</button>
      </div>
      {pestana === 'bitacora' ? <Bitacora /> : (
        <>
          <div className="barra-filtros">
            <Buscador valor={buscar} onCambio={setBuscar} placeholder="Buscar usuario, nombre o correo…" />
            <select value={rol} onChange={(e) => setRol(e.target.value)} aria-label="Rol">
              <option value="">Todos los roles</option>
              {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.etiqueta}</option>)}
            </select>
          </div>
          {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
          {!usuarios && !error && <Cargando />}
          {usuarios?.length === 0 && <Vacio icono="userCog">No hay usuarios con esos filtros.</Vacio>}
          {usuarios?.length > 0 && (
            <section className="tarjeta tabla-contenedor">
              <table className="tabla">
                <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Último acceso</th><th /></tr></thead>
                <tbody>
                  {usuarios.map((u) => (
                    <tr key={u.id} className={u.activo ? '' : 'fila-inactiva'}>
                      <td><strong>{u.usuario}</strong><br /><small className="texto-suave">{u.nombre}{u.email && ` · ${u.email}`}</small></td>
                      <td><RolChip rol={u.rol} /></td>
                      <td>
                        {!u.activo ? <span className="badge estado-anulada">Inactiva</span>
                          : u.bloqueado ? <span className="badge estado-rechazada">Bloqueada</span>
                            : u.debeCambiarPassword ? <span className="badge estado-pendiente">Contraseña temporal</span>
                              : <span className="badge estado-aprobada">Activa</span>}
                      </td>
                      <td>{u.ultimoAcceso ? haceCuanto(u.ultimoAcceso) : <span className="texto-suave">Nunca</span>}</td>
                      <td className="acciones">
                        {u.bloqueado && <button className="btn-icono" onClick={() => accion(() => usuarioService.desbloquear(u.id), 'Cuenta desbloqueada')} title="Desbloquear" aria-label={`Desbloquear ${u.usuario}`}><Icon name="lock" size={16} /></button>}
                        <button className="btn-icono" onClick={() => restablecer(u)} title="Restablecer contraseña" aria-label={`Restablecer contraseña de ${u.usuario}`}><Icon name="key" size={16} /></button>
                        <button className="btn-icono" onClick={() => setEditando(u)} aria-label={`Editar ${u.usuario}`}><Icon name="edit" size={16} /></button>
                        {u.id !== yo.id && <button className="btn-icono peligro" onClick={() => setPorEliminar(u)} aria-label={`Eliminar ${u.usuario}`}><Icon name="trash" size={16} /></button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}
      {editando && (
        <Modal titulo={editando.id ? `Editar ${editando.usuario}` : 'Nuevo usuario'} onClose={() => setEditando(null)}>
          <UsuarioForm usuario={editando} onCancelar={() => setEditando(null)} onGuardado={(r, edit) => {
            setEditando(null)
            recargar()
            if (edit) notificar('Usuario actualizado')
            else setCredencial({ titulo: r.usuario.nombre, cuenta: { usuario: r.usuario.usuario, passwordTemporal: r.passwordTemporal } })
          }} />
        </Modal>
      )}
      {credencial && (
        <Modal titulo="Credenciales" subtitulo={credencial.titulo} onClose={() => setCredencial(null)}>
          <Credencial cuenta={credencial.cuenta} />
          <footer className="form-acciones"><button className="btn btn-primario" onClick={() => setCredencial(null)}>Listo</button></footer>
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Eliminar usuario" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar la cuenta <strong>{porEliminar.usuario}</strong>? La ficha académica se conserva.</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={async () => { setPorEliminar(null); await accion(() => usuarioService.eliminar(porEliminar.id), 'Usuario eliminado') }} />
        </Modal>
      )}
    </>
  )
}
