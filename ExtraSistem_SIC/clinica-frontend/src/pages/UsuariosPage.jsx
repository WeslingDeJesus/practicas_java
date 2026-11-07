import { useState } from 'react'
import { empleadoService, leerError, usuarioService } from '../api/servicio'
import { Alerta, Buscador, Campo, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { formatoFechaHora, haceCuanto, iniciales, ROLES } from '../utils/formato'
import { NIVEL, numeroONulo, useDatos, useFormulario, useRetardo, useSesion } from '../utils/hooks'

const DESCRIPCION_ROL = {
  EMPLEADO: 'Registra y consulta sus propias horas extra',
  SUPERVISOR: 'Además aprueba las horas de los departamentos que supervisa',
  RRHH: 'Valida, gestiona empleados, departamentos, nómina y usuarios inferiores',
  ADMIN: 'Acceso total, incluidas las reglas de cálculo',
}

function UsuarioForm({ cuenta, rolesAsignables, onGuardado, onCancelar }) {
  const editando = Boolean(cuenta?.id)
  const { datos: empleados } = useDatos(() => empleadoService.listar({ activos: true }), [])
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    {
      usuario: cuenta?.usuario ?? '', nombre: cuenta?.nombre ?? '', email: cuenta?.email ?? '',
      rol: cuenta?.rol ?? 'EMPLEADO', empleadoId: cuenta?.empleado?.id ?? '', activo: cuenta?.activo ?? true, password: '',
    },
    (f) => {
      const cuerpo = { ...f, empleadoId: numeroONulo(f.empleadoId), email: f.email || null, password: f.password || null }
      return editando ? usuarioService.actualizar(cuenta.id, cuerpo) : usuarioService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )

  const elegirEmpleado = (e) => {
    cambiar(e)
    const emp = empleados?.find((x) => String(x.id) === e.target.value)
    if (emp && !form.nombre) cambiar({ target: { name: 'nombre', value: emp.nombreCompleto } })
    if (emp && !form.email && emp.email) cambiar({ target: { name: 'email', value: emp.email } })
  }

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <Campo label="Empleado vinculado" error={errores.empleadoId}>
        <select name="empleadoId" value={form.empleadoId} onChange={elegirEmpleado}>
          <option value="">Ninguno (cuenta administrativa)</option>
          {empleados?.map((e) => <option key={e.id} value={e.id}>{e.nombreCompleto} · {e.departamento.nombre}</option>)}
        </select>
      </Campo>
      <div className="fila">
        <Campo label="Usuario *" error={errores.usuario}><input name="usuario" value={form.usuario} onChange={cambiar} maxLength={40} autoCapitalize="none" /></Campo>
        <Campo label="Nombre *" error={errores.nombre}><input name="nombre" value={form.nombre} onChange={cambiar} maxLength={120} /></Campo>
      </div>
      <div className="fila">
        <Campo label="Email" error={errores.email}><input type="email" name="email" value={form.email} onChange={cambiar} maxLength={120} /></Campo>
        <Campo label="Nivel de acceso *" error={errores.rol}>
          <select name="rol" value={form.rol} onChange={cambiar}>
            {rolesAsignables.map((r) => <option key={r} value={r}>{ROLES[r].nivel}. {ROLES[r].etiqueta}</option>)}
          </select>
        </Campo>
      </div>
      <p className="texto-suave texto-chico nota-form">{DESCRIPCION_ROL[form.rol]}</p>
      {!editando && (
        <Campo label="Contraseña inicial" error={errores.password}>
          <input type="password" name="password" value={form.password} onChange={cambiar} autoComplete="new-password" placeholder="Vacía = se genera una temporal" />
        </Campo>
      )}
      <label className="interruptor">
        <input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} />
        <span className="interruptor-pista" aria-hidden="true" />
        <span><strong>Cuenta activa</strong><small className="texto-suave">Desactivarla cierra sus sesiones</small></span>
      </label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear usuario'}</button>
      </footer>
    </form>
  )
}

export default function UsuariosPage({ notificar }) {
  const { usuario: yo, puede } = useSesion()
  const { datos: usuarios, error, recargar } = useDatos(() => usuarioService.listar(), [])
  const [busqueda, setBusqueda] = useState('')
  const q = useRetardo(busqueda).toLowerCase()
  const [editando, setEditando] = useState(null)
  const [credencial, setCredencial] = useState(null) // { usuario, password }

  const esAdmin = puede(NIVEL.ADMIN)
  const rolesAsignables = Object.keys(ROLES).filter((r) => esAdmin || ROLES[r].nivel < yo.nivel)
  const gestionable = (u) => esAdmin || ROLES[u.rol].nivel < yo.nivel

  const accion = async (fn, u, ok) => {
    try {
      const r = await fn(u.id)
      if (r?.passwordTemporal) setCredencial({ usuario: r.usuario.usuario, password: r.passwordTemporal })
      else notificar(ok)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }

  const lista = usuarios?.filter((u) => !q || `${u.usuario} ${u.nombre} ${u.rolEtiqueta}`.toLowerCase().includes(q))

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Usuarios</h1>
          <p className="texto-suave">{esAdmin ? 'Gestionas cuentas de todos los niveles' : 'Gestionas cuentas de empleados y supervisores'}</p>
        </div>
        <button className="btn btn-primario" onClick={() => setEditando({})}><Icon name="userPlus" size={17} /> Nuevo usuario</button>
      </header>

      <ul className="niveles">
        {Object.entries(ROLES).map(([k, r]) => (
          <li key={k} className="tarjeta">
            <span className="nivel-numero">{r.nivel}</span>
            <div><strong>{r.etiqueta}</strong><p className="texto-suave texto-chico">{DESCRIPCION_ROL[k]}</p></div>
            <span className="contador-rol">{usuarios?.filter((u) => u.rol === k && u.activo).length ?? '–'}</span>
          </li>
        ))}
      </ul>

      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar usuario, nombre o rol…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !lista ? <Cargando />
          : lista.length === 0 ? <Vacio icono="userCog">Ningún usuario coincide.</Vacio>
            : (
              <div className="tarjeta tabla-contenedor">
                <table className="tabla">
                  <thead><tr><th>Usuario</th><th>Nivel</th><th>Empleado</th><th>Estado</th><th>Último acceso</th><th aria-label="Acciones" /></tr></thead>
                  <tbody>
                    {lista.map((u) => (
                      <tr key={u.id} className={u.activo ? '' : 'fila-inactiva'}>
                        <td>
                          <div className="persona-celda">
                            <span className="avatar">{iniciales(u.nombre)}</span>
                            <div><strong>{u.nombre}{u.id === yo.id && ' (tú)'}</strong><span className="texto-suave">@{u.usuario}{u.email && ` · ${u.email}`}</span></div>
                          </div>
                        </td>
                        <td data-label="Nivel"><span className={`chip rol-${u.rol.toLowerCase()}`}>{ROLES[u.rol].nivel}. {u.rolEtiqueta}</span></td>
                        <td data-label="Empleado">{u.empleado?.nombreCompleto ?? <span className="texto-suave">—</span>}</td>
                        <td data-label="Estado">
                          {!u.activo ? <span className="badge estado-anulada">Inactiva</span>
                            : u.bloqueado ? <span className="badge estado-rechazada">Bloqueada</span>
                              : u.debeCambiarPassword ? <span className="badge estado-pendiente">Clave temporal</span>
                                : <span className="badge estado-aprobada">Activa</span>}
                        </td>
                        <td data-label="Último acceso" title={formatoFechaHora(u.ultimoAcceso)}>{u.ultimoAcceso ? haceCuanto(u.ultimoAcceso) : <span className="texto-suave">Nunca</span>}</td>
                        <td className="acciones">
                          {gestionable(u) && u.id !== yo.id && (
                            <>
                              {u.bloqueado && <button className="btn-icono" title="Desbloquear" aria-label="Desbloquear" onClick={() => accion(usuarioService.desbloquear, u, 'Cuenta desbloqueada')}><Icon name="lock" size={17} /></button>}
                              <button className="btn-icono" title="Restablecer contraseña" aria-label={`Restablecer contraseña de ${u.usuario}`} onClick={() => accion(usuarioService.restablecerPassword, u)}><Icon name="key" size={17} /></button>
                              <button className="btn-icono" title="Editar" aria-label={`Editar a ${u.usuario}`} onClick={() => setEditando(u)}><Icon name="edit" size={17} /></button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

      {editando && (
        <Modal titulo={editando.id ? `Editar @${editando.usuario}` : 'Nuevo usuario'} onClose={() => setEditando(null)} ancho="grande">
          <UsuarioForm cuenta={editando} rolesAsignables={rolesAsignables} onCancelar={() => setEditando(null)}
            onGuardado={(r, edit) => {
              setEditando(null)
              recargar()
              if (!edit && r.passwordTemporal) setCredencial({ usuario: r.usuario.usuario, password: r.passwordTemporal })
              else notificar(edit ? 'Usuario actualizado' : 'Usuario creado')
            }} />
        </Modal>
      )}
      {credencial && (
        <Modal titulo="Contraseña temporal" onClose={() => setCredencial(null)}>
          <div className="exito">
            <span className="estado-icono"><Icon name="key" size={26} /></span>
            <p className="texto-suave">Entrégala a <strong>@{credencial.usuario}</strong>. Solo se muestra esta vez y deberá cambiarla al entrar.</p>
            <code className="credencial">{credencial.password}</code>
          </div>
          <footer className="form-acciones centrado"><button className="btn btn-primario" onClick={() => setCredencial(null)}>Entendido</button></footer>
        </Modal>
      )}
    </>
  )
}
