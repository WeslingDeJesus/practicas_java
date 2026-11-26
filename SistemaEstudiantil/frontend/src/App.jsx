import { useCallback, useEffect, useMemo, useState } from 'react'
import { alExigirCambioPassword, alPerderSesion, authService, guardarToken, leerToken } from './api/servicio'
import CambioPassword from './components/CambioPassword'
import { Cargando } from './components/Campo'
import Icon from './components/Icon'
import Logo from './components/Logo'
import Modal from './components/Modal'
import AnunciosPage from './pages/AnunciosPage'
import AsistentePage from './pages/AsistentePage'
import CalendarioPage from './pages/CalendarioPage'
import CalificacionesPage from './pages/CalificacionesPage'
import CarrerasPage from './pages/CarrerasPage'
import DocentesPage from './pages/DocentesPage'
import EstudiantesPage from './pages/EstudiantesPage'
import HorarioPage from './pages/HorarioPage'
import InicioPage from './pages/InicioPage'
import InscripcionPage from './pages/InscripcionPage'
import LoginPage from './pages/LoginPage'
import MateriasPage from './pages/MateriasPage'
import MisSeccionesPage from './pages/MisSeccionesPage'
import PeriodosPage from './pages/PeriodosPage'
import RecintosPage from './pages/RecintosPage'
import SeccionesPage from './pages/SeccionesPage'
import TramitesPage from './pages/TramitesPage'
import UsuariosPage from './pages/UsuariosPage'
import { iniciales, INSTITUCION } from './utils/formato'
import { ROL, SesionContext } from './utils/hooks'

const { ESTUDIANTE, DOCENTE, ADMIN } = ROL
const TODOS = [ESTUDIANTE, DOCENTE, ADMIN]

/** Secciones del menú, agrupadas, con los roles que las ven. */
const SECCIONES = [
  { id: 'inicio', etiqueta: 'Panel', icono: 'home', roles: TODOS, pagina: InicioPage },
  { id: 'asistente', etiqueta: 'Asistente IA', icono: 'sparkles', roles: TODOS, pagina: AsistentePage },
  { grupo: 'Académico', roles: [ESTUDIANTE] },
  { id: 'inscripcion', etiqueta: 'Inscripción', icono: 'plusCircle', roles: [ESTUDIANTE], pagina: InscripcionPage },
  { id: 'horario', etiqueta: 'Mi horario', icono: 'calendar', roles: [ESTUDIANTE], pagina: HorarioPage },
  { id: 'calificaciones', etiqueta: 'Calificaciones', icono: 'graduation', roles: [ESTUDIANTE], pagina: CalificacionesPage },
  { grupo: 'Docencia', roles: [DOCENTE] },
  { id: 'mis-secciones', etiqueta: 'Mis secciones', icono: 'clipboard', roles: [DOCENTE], pagina: MisSeccionesPage },
  { grupo: 'Gestión académica', roles: [ADMIN] },
  { id: 'estudiantes', etiqueta: 'Estudiantes', icono: 'users', roles: [ADMIN], pagina: EstudiantesPage },
  { id: 'docentes', etiqueta: 'Docentes', icono: 'briefcase', roles: [ADMIN], pagina: DocentesPage },
  { id: 'carreras', etiqueta: 'Carreras y pensum', icono: 'book', roles: [ADMIN], pagina: CarrerasPage },
  { id: 'materias', etiqueta: 'Materias', icono: 'layers', roles: [ADMIN], pagina: MateriasPage },
  { id: 'periodos', etiqueta: 'Períodos', icono: 'clock', roles: [ADMIN], pagina: PeriodosPage },
  { id: 'secciones', etiqueta: 'Secciones', icono: 'list', roles: [ADMIN], pagina: SeccionesPage },
  { grupo: 'Universidad', roles: TODOS },
  { id: 'recintos', etiqueta: 'Recintos y aulas', icono: 'mapPin', roles: TODOS, pagina: RecintosPage },
  { id: 'calendario', etiqueta: 'Calendario', icono: 'calendar', roles: TODOS, pagina: CalendarioPage },
  { id: 'anuncios', etiqueta: 'Anuncios', icono: 'megaphone', roles: TODOS, pagina: AnunciosPage },
  { id: 'tramites', etiqueta: 'Trámites y preguntas', icono: 'help', roles: TODOS, pagina: TramitesPage },
  { grupo: 'Sistema', roles: [ADMIN] },
  { id: 'usuarios', etiqueta: 'Usuarios', icono: 'userCog', roles: [ADMIN], pagina: UsuariosPage },
]

/** Navegación con el hash de la URL: #/seccion?param=valor */
const leerRuta = () => {
  const [camino, query = ''] = window.location.hash.replace(/^#\/?/, '').split('?')
  return { seccion: camino.split('/')[0], params: Object.fromEntries(new URLSearchParams(query)) }
}

const leerMenuFijo = () => {
  try { return localStorage.getItem('sige-menu-fijo') === '1' } catch { return false }
}

export default function App() {
  const [ruta, setRuta] = useState(leerRuta)
  const [menuFijo, setMenuFijo] = useState(leerMenuFijo)
  const [toast, setToast] = useState(null) // { texto, tipo: 'ok' | 'error' }
  const [sesion, setSesion] = useState({ cargando: Boolean(leerToken()), usuario: null })
  const [cambiandoPassword, setCambiandoPassword] = useState(false)
  const notificar = useCallback((texto, tipo = 'ok') => setToast({ texto, tipo }), [])

  const cerrarSesion = useCallback(async (aviso) => {
    try { if (leerToken()) await authService.logout() } catch { /* el token ya no era válido */ }
    guardarToken(null)
    setSesion({ cargando: false, usuario: null })
    if (aviso) notificar(aviso, 'error')
  }, [notificar])

  // Restaura la sesión guardada al abrir la app
  useEffect(() => {
    if (!leerToken()) return
    authService.yo()
      .then((usuario) => setSesion({ cargando: false, usuario }))
      .catch(() => { guardarToken(null); setSesion({ cargando: false, usuario: null }) })
  }, [])

  useEffect(() => {
    alPerderSesion(() => {
      guardarToken(null)
      setSesion((s) => {
        if (s.usuario) setToast({ texto: 'Tu sesión expiró. Vuelve a iniciar sesión', tipo: 'error' })
        return { cargando: false, usuario: null }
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
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), toast.tipo === 'error' ? 5000 : 3000)
    return () => clearTimeout(t)
  }, [toast])

  const usuario = sesion.usuario
  const contexto = useMemo(() => ({
    usuario,
    es: (...roles) => Boolean(usuario && roles.includes(usuario.rol)),
    cerrarSesion,
  }), [usuario, cerrarSesion])

  const alternarMenu = () => {
    const valor = !menuFijo
    setMenuFijo(valor)
    try { localStorage.setItem('sige-menu-fijo', valor ? '1' : '0') } catch { /* sin almacenamiento */ }
  }

  /** Tras cambiar la contraseña el backend entrega un token nuevo. */
  const alCambiarPassword = (r) => {
    guardarToken(r.token)
    setSesion({ cargando: false, usuario: r.usuario })
    setCambiandoPassword(false)
    notificar('Contraseña actualizada')
  }

  const toastVista = toast && (
    <div className={`toast toast-${toast.tipo}`} role={toast.tipo === 'error' ? 'alert' : 'status'}>
      <Icon name={toast.tipo === 'error' ? 'alert' : 'check'} size={16} /> {toast.texto}
    </div>
  )

  if (sesion.cargando) return <div className="pantalla-centro"><Cargando /></div>

  if (!usuario) {
    return (
      <>
        <LoginPage onEntrar={(r) => { guardarToken(r.token); setSesion({ cargando: false, usuario: r.usuario }) }} />
        {toastVista}
      </>
    )
  }

  if (usuario.debeCambiarPassword) {
    return (
      <div className="pantalla-centro login-fondo">
        <div className="tarjeta login-tarjeta">
          <span className="estado-icono"><Icon name="key" size={26} /></span>
          <h1>Crea tu contraseña</h1>
          <p className="texto-suave">Hola, {usuario.nombre}. Tu contraseña es temporal: elige una nueva para continuar.</p>
          <CambioPassword onGuardado={alCambiarPassword} onCancelar={() => cerrarSesion()} textoCancelar="Salir" />
        </div>
        {toastVista}
      </div>
    )
  }

  const visibles = SECCIONES.filter((s) => s.roles.includes(usuario.rol))
  const paginas = visibles.filter((s) => s.id)
  const actual = paginas.find((s) => s.id === ruta.seccion) ?? paginas[0]
  const Pagina = actual.pagina

  return (
    <SesionContext.Provider value={contexto}>
      <div className={`layout ${menuFijo ? 'menu-fijo' : ''}`}>
        <aside className="sidebar">
          <div className="marca">
            <span className="marca-logo"><Logo /></span>
            <span className="etiqueta">SIGE <small>{INSTITUCION}</small></span>
          </div>

          <nav>
            {visibles.map((s) => s.grupo
              ? <div key={s.grupo} className="nav-grupo">{s.grupo}</div>
              : (
                <a key={s.id} href={`#/${s.id}`} className={actual.id === s.id ? 'activo' : ''}
                  aria-current={actual.id === s.id ? 'page' : undefined} aria-label={s.etiqueta} title={s.etiqueta}>
                  <span className="nav-icono"><Icon name={s.icono} size={20} /></span>
                  <span className="etiqueta">{s.etiqueta}</span>
                </a>
              ))}
          </nav>

          <div className="sidebar-pie">
            <div className="usuario-chip" title={`${usuario.nombre} · ${usuario.rolEtiqueta}`}>
              <span className="nav-icono avatar-menu">{iniciales(usuario.nombre)}</span>
              <span className="etiqueta">
                <strong>{usuario.nombre}</strong>
                <small>{usuario.rolEtiqueta} · {usuario.usuario}</small>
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

        <main className="contenido" key={actual.id}>
          <Pagina notificar={notificar} params={ruta.params} />
        </main>

        {cambiandoPassword && (
          <Modal titulo="Cambiar contraseña" subtitulo="Mínimo 8 caracteres, con letras y números" onClose={() => setCambiandoPassword(false)}>
            <CambioPassword onGuardado={alCambiarPassword} onCancelar={() => setCambiandoPassword(false)} />
          </Modal>
        )}
        {toastVista}
      </div>
    </SesionContext.Provider>
  )
}
