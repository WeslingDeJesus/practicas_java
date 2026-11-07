import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  alExigirCambioPassword, alPerderSesion, authService, configuracionService, guardarToken, horaExtraService, leerToken,
} from './api/servicio'
import CambioPassword from './components/CambioPassword'
import { Cargando } from './components/Campo'
import Icon from './components/Icon'
import Modal from './components/Modal'
import AprobacionesPage from './pages/AprobacionesPage'
import AuditoriaPage from './pages/AuditoriaPage'
import ConfiguracionPage from './pages/ConfiguracionPage'
import DepartamentosPage from './pages/DepartamentosPage'
import EmpleadosPage from './pages/EmpleadosPage'
import HorasPage from './pages/HorasPage'
import InicioPage from './pages/InicioPage'
import LoginPage from './pages/LoginPage'
import NominaPage from './pages/NominaPage'
import ReporteImpresoPage from './pages/ReporteImpresoPage'
import ReportesPage from './pages/ReportesPage'
import UsuariosPage from './pages/UsuariosPage'
import { iniciales } from './utils/formato'
import { NIVEL, SesionContext } from './utils/hooks'

/** Secciones del menú y nivel mínimo para verlas (1 empleado … 4 administrador). */
const SECCIONES = [
  { id: 'inicio', etiqueta: 'Panel', icono: 'home', nivel: NIVEL.EMPLEADO },
  { id: 'horas', etiqueta: 'Horas extra', icono: 'clock', nivel: NIVEL.EMPLEADO },
  { id: 'aprobaciones', etiqueta: 'Aprobaciones', icono: 'checkSquare', nivel: NIVEL.SUPERVISOR },
  { id: 'reportes', etiqueta: 'Reportes', icono: 'chart', nivel: NIVEL.EMPLEADO },
  { id: 'empleados', etiqueta: 'Empleados', icono: 'users', nivel: NIVEL.SUPERVISOR },
  { id: 'departamentos', etiqueta: 'Departamentos', icono: 'building', nivel: NIVEL.RRHH },
  { id: 'nomina', etiqueta: 'Nómina', icono: 'wallet', nivel: NIVEL.RRHH },
  { id: 'usuarios', etiqueta: 'Usuarios', icono: 'userCog', nivel: NIVEL.RRHH },
  { id: 'configuracion', etiqueta: 'Configuración', icono: 'settings', nivel: NIVEL.RRHH },
  { id: 'auditoria', etiqueta: 'Auditoría', icono: 'history', nivel: NIVEL.RRHH },
]

/**
 * Navegación con el hash de la URL:
 *   #/horas                      → sección
 *   #/imprimir/reporte?desde=…   → reporte listo para imprimir (sin menú)
 */
const leerRuta = () => {
  const [camino, query = ''] = window.location.hash.replace(/^#\/?/, '').split('?')
  const [seccion, ...resto] = camino.split('/')
  return { seccion, sub: resto[0], params: Object.fromEntries(new URLSearchParams(query)) }
}

const leerMenuFijo = () => {
  try { return localStorage.getItem('menu-fijo') === '1' } catch { return false }
}

export default function App() {
  const [ruta, setRuta] = useState(leerRuta)
  const [menuFijo, setMenuFijo] = useState(leerMenuFijo)
  const [toast, setToast] = useState(null) // { texto, tipo: 'ok' | 'error' }
  const [sesion, setSesion] = useState({ cargando: Boolean(leerToken()), usuario: null, config: null })
  const [cambiandoPassword, setCambiandoPassword] = useState(false)
  const [porAprobar, setPorAprobar] = useState(0)
  const notificar = useCallback((texto, tipo = 'ok') => setToast({ texto, tipo }), [])

  const cerrarSesion = useCallback(async (aviso) => {
    try { if (leerToken()) await authService.logout() } catch { /* el token ya no era válido */ }
    guardarToken(null)
    setSesion({ cargando: false, usuario: null, config: null })
    if (aviso) notificar(aviso, 'error')
  }, [notificar])

  const iniciarSesion = useCallback(async (usuario) => {
    const config = await configuracionService.obtener().catch(() => null)
    setSesion({ cargando: false, usuario, config })
  }, [])

  // Restaura la sesión guardada al abrir la app
  useEffect(() => {
    if (!leerToken()) return
    authService.yo()
      .then((u) => (u.debeCambiarPassword ? setSesion({ cargando: false, usuario: u, config: null }) : iniciarSesion(u)))
      .catch(() => { guardarToken(null); setSesion({ cargando: false, usuario: null, config: null }) })
  }, [iniciarSesion])

  useEffect(() => {
    alPerderSesion(() => {
      guardarToken(null)
      setSesion((s) => {
        if (s.usuario) setToast({ texto: 'Tu sesión expiró. Vuelve a iniciar sesión', tipo: 'error' })
        return { cargando: false, usuario: null, config: null }
      })
    })
    alExigirCambioPassword(() => setSesion((s) => (s.usuario ? { ...s, usuario: { ...s.usuario, debeCambiarPassword: true } } : s)))
  }, [])

  useEffect(() => {
    const alCambiar = () => { setRuta(leerRuta()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.tipo === 'error' ? 5000 : 3000)
    return () => clearTimeout(t)
  }, [toast])

  const nivel = sesion.usuario?.nivel ?? 0
  const listo = Boolean(sesion.usuario && !sesion.usuario.debeCambiarPassword)

  // Contador de solicitudes por aprobar en el menú; se refresca al navegar
  const refrescarPendientes = useCallback(() => {
    if (nivel < NIVEL.SUPERVISOR) return
    horaExtraService.porAprobar().then((l) => setPorAprobar(l.length)).catch(() => {})
  }, [nivel])
  useEffect(() => { if (listo) refrescarPendientes() }, [listo, ruta, refrescarPendientes])

  const contexto = useMemo(() => ({
    usuario: sesion.usuario,
    config: sesion.config,
    puede: (minimo) => nivel >= minimo,
    cerrarSesion,
    actualizarConfig: (config) => setSesion((s) => ({ ...s, config })),
    refrescarPendientes,
  }), [sesion, nivel, cerrarSesion, refrescarPendientes])

  const alternarMenu = () => {
    const valor = !menuFijo
    setMenuFijo(valor)
    try { localStorage.setItem('menu-fijo', valor ? '1' : '0') } catch { /* sin almacenamiento */ }
  }

  const toastVista = toast && (
    <div className={`toast toast-${toast.tipo}`} role={toast.tipo === 'error' ? 'alert' : 'status'}>
      <Icon name={toast.tipo === 'error' ? 'alert' : 'check'} size={16} /> {toast.texto}
    </div>
  )

  if (sesion.cargando) return <div className="pantalla-centro"><Cargando /></div>

  if (!sesion.usuario) {
    return (
      <>
        <LoginPage onEntrar={(r) => {
          guardarToken(r.token)
          if (r.usuario.debeCambiarPassword) setSesion({ cargando: false, usuario: r.usuario, config: null })
          else iniciarSesion(r.usuario)
        }} />
        {toastVista}
      </>
    )
  }

  if (sesion.usuario.debeCambiarPassword) {
    return (
      <div className="pantalla-centro">
        <div className="tarjeta login-tarjeta">
          <span className="estado-icono"><Icon name="key" size={26} /></span>
          <h1>Crea tu contraseña</h1>
          <p className="texto-suave">
            Hola, {sesion.usuario.nombre}. Tu contraseña es temporal: elige una nueva para continuar.
          </p>
          <CambioPassword
            onGuardado={(u) => { notificar('Contraseña actualizada'); iniciarSesion(u) }}
            onCancelar={() => cerrarSesion()} textoCancelar="Salir"
          />
        </div>
        {toastVista}
      </div>
    )
  }

  if (ruta.seccion === 'imprimir' && ruta.sub === 'reporte') {
    return (
      <SesionContext.Provider value={contexto}>
        <ReporteImpresoPage params={ruta.params} />
      </SesionContext.Provider>
    )
  }

  const visibles = SECCIONES.filter((s) => nivel >= s.nivel)
  const seccion = visibles.some((s) => s.id === ruta.seccion) ? ruta.seccion : 'inicio'
  const props = { notificar }
  const u = sesion.usuario

  return (
    <SesionContext.Provider value={contexto}>
      <div className={`layout ${menuFijo ? 'menu-fijo' : ''}`}>
        <aside className="sidebar">
          <div className="marca">
            <span className="marca-logo"><img src="/logo.png" alt="Super Camionero" /></span>
            <span className="etiqueta">Super Camionero <small>Gestión de horas extra</small></span>
          </div>

          <nav>
            {visibles.map((s) => (
              <a
                key={s.id} href={`#/${s.id}`} className={seccion === s.id ? 'activo' : ''}
                aria-current={seccion === s.id ? 'page' : undefined} aria-label={s.etiqueta} title={s.etiqueta}
              >
                <span className="nav-icono">
                  <Icon name={s.icono} size={20} />
                  {s.id === 'aprobaciones' && porAprobar > 0 && <span className="nav-contador">{porAprobar > 99 ? '99+' : porAprobar}</span>}
                </span>
                <span className="etiqueta">{s.etiqueta}</span>
              </a>
            ))}
          </nav>

          <div className="sidebar-pie">
            <div className="usuario-chip" title={`${u.nombre} · ${u.rolEtiqueta}`}>
              <span className="nav-icono avatar-menu">{iniciales(u.nombre)}</span>
              <span className="etiqueta">
                <strong>{u.nombre}</strong>
                <small>{u.rolEtiqueta}</small>
              </span>
            </div>
            <button className="sidebar-toggle" onClick={() => setCambiandoPassword(true)} aria-label="Cambiar contraseña" title="Cambiar contraseña">
              <span className="nav-icono"><Icon name="key" size={18} /></span>
              <span className="etiqueta">Cambiar contraseña</span>
            </button>
            <button className="sidebar-toggle" onClick={() => cerrarSesion()} aria-label="Cerrar sesión" title="Cerrar sesión">
              <span className="nav-icono"><Icon name="logout" size={18} /></span>
              <span className="etiqueta">Cerrar sesión</span>
            </button>
            <button className="sidebar-toggle solo-escritorio" onClick={alternarMenu} aria-label={menuFijo ? 'Contraer menú' : 'Fijar menú abierto'}>
              <span className="nav-icono"><Icon name={menuFijo ? 'contraer' : 'expandir'} size={18} /></span>
              <span className="etiqueta">{menuFijo ? 'Contraer' : 'Fijar abierto'}</span>
            </button>
          </div>
        </aside>

        <main className="contenido" key={seccion}>
          {seccion === 'inicio' && <InicioPage {...props} />}
          {seccion === 'horas' && <HorasPage {...props} params={ruta.params} />}
          {seccion === 'aprobaciones' && <AprobacionesPage {...props} />}
          {seccion === 'reportes' && <ReportesPage {...props} />}
          {seccion === 'empleados' && <EmpleadosPage {...props} />}
          {seccion === 'departamentos' && <DepartamentosPage {...props} />}
          {seccion === 'nomina' && <NominaPage {...props} />}
          {seccion === 'usuarios' && <UsuariosPage {...props} />}
          {seccion === 'configuracion' && <ConfiguracionPage {...props} />}
          {seccion === 'auditoria' && <AuditoriaPage />}
        </main>

        {cambiandoPassword && (
          <Modal titulo="Cambiar contraseña" subtitulo="Mínimo 8 caracteres, con letras y números" onClose={() => setCambiandoPassword(false)}>
            <CambioPassword
              onGuardado={() => { setCambiandoPassword(false); notificar('Contraseña actualizada') }}
              onCancelar={() => setCambiandoPassword(false)}
            />
          </Modal>
        )}
        {toastVista}
      </div>
    </SesionContext.Provider>
  )
}
