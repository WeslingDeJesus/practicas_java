import { authService } from '../api/servicio'
import { Alerta, Campo } from '../components/Campo'
import Icon from '../components/Icon'
import { useFormulario } from '../utils/hooks'

/** Cuentas de ejemplo que crea el backend con app.datos-demo=true (contraseña demo1234). */
const DEMO = [
  { usuario: 'admin', rol: 'Administrador', detalle: 'Todo, incluidas reglas y usuarios' },
  { usuario: 'cvargas', rol: 'RRHH', detalle: 'Valida, nómina, empleados' },
  { usuario: 'mperez', rol: 'Supervisor', detalle: 'Aprueba Operaciones' },
  { usuario: 'jrodriguez', rol: 'Empleado', detalle: 'Registra sus horas' },
]

export default function LoginPage({ onEntrar }) {
  const { form, cambiar, setForm, errores, mensaje, guardando, enviar } = useFormulario(
    { usuario: '', password: '' },
    (f) => authService.login(f.usuario.trim(), f.password),
    onEntrar,
  )

  return (
    <div className="pantalla-centro login-fondo">
      <div className="login-contenedor">
        <div className="tarjeta login-tarjeta">
          <img className="login-logo-img" src="/logo.png" alt="Super Camionero" />
          <h1>Gestión de horas extra</h1>
          <p className="texto-suave">Inicia sesión para continuar</p>

          <form className="form" onSubmit={enviar} noValidate>
            <Alerta>{mensaje}</Alerta>
            <Campo label="Usuario" error={errores.usuario}>
              <input name="usuario" value={form.usuario} onChange={cambiar} autoComplete="username" autoFocus autoCapitalize="none" />
            </Campo>
            <Campo label="Contraseña" error={errores.password}>
              <input type="password" name="password" value={form.password} onChange={cambiar} autoComplete="current-password" />
            </Campo>
            <button type="submit" className="btn btn-primario btn-bloque" disabled={guardando}>
              <Icon name="lock" size={16} /> {guardando ? 'Entrando…' : 'Iniciar sesión'}
            </button>
          </form>
        </div>

        <div className="tarjeta login-demo">
          <p className="form-seccion">Usuarios de demostración <small className="texto-suave">contraseña demo1234</small></p>
          <ul>
            {DEMO.map((d) => (
              <li key={d.usuario}>
                <button type="button" className="demo-usuario" onClick={() => setForm({ usuario: d.usuario, password: 'demo1234' })}>
                  <strong>{d.usuario}</strong>
                  <span className="chip">{d.rol}</span>
                  <span className="texto-suave">{d.detalle}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
