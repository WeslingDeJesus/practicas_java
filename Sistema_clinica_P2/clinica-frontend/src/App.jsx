import { useCallback, useEffect, useState } from 'react'
import Icon from './components/Icon'
import AuditoriaPage from './pages/AuditoriaPage'
import CitasPage from './pages/CitasPage'
import ConsultasPage from './pages/ConsultasPage'
import ExpedientePage from './pages/ExpedientePage'
import InicioPage from './pages/InicioPage'
import MedicosPage from './pages/MedicosPage'
import PacientesPage from './pages/PacientesPage'
import RecetaImpresaPage from './pages/RecetaImpresaPage'
import RecetasPage from './pages/RecetasPage'

const SECCIONES = [
  { id: 'inicio', etiqueta: 'Panel', icono: 'home' },
  { id: 'citas', etiqueta: 'Agenda', icono: 'calendar' },
  { id: 'pacientes', etiqueta: 'Pacientes', icono: 'users' },
  { id: 'consultas', etiqueta: 'Consultas', icono: 'stethoscope' },
  { id: 'recetas', etiqueta: 'Recetas', icono: 'pill' },
  { id: 'medicos', etiqueta: 'Médicos', icono: 'doctor' },
  { id: 'auditoria', etiqueta: 'Auditoría', icono: 'history' },
]

/**
 * Navegación simple con el hash de la URL:
 *   #/pacientes        → sección
 *   #/pacientes/5      → expediente del paciente 5
 *   #/imprimir/receta/7 → receta 7 para imprimir (sin menú)
 */
const leerRuta = () => {
  const [seccion, ...resto] = window.location.hash.replace(/^#\/?/, '').split('/')
  if (seccion === 'imprimir') return { seccion, tipo: resto[0], id: resto[1] }
  return { seccion: SECCIONES.some((s) => s.id === seccion) ? seccion : 'inicio', id: resto[0] }
}

// Preferencia del menú fijo; localStorage puede no estar disponible
const leerMenuFijo = () => {
  try { return localStorage.getItem('menu-fijo') === '1' } catch { return false }
}

export default function App() {
  const [ruta, setRuta] = useState(leerRuta)
  const [menuFijo, setMenuFijo] = useState(leerMenuFijo)
  const [toast, setToast] = useState(null) // { texto, tipo: 'ok' | 'error' }
  const notificar = useCallback((texto, tipo = 'ok') => setToast({ texto, tipo }), [])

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

  const alternarMenu = () => {
    const valor = !menuFijo
    setMenuFijo(valor)
    try { localStorage.setItem('menu-fijo', valor ? '1' : '0') } catch { /* sin almacenamiento */ }
  }

  if (ruta.seccion === 'imprimir' && ruta.tipo === 'receta') {
    return <RecetaImpresaPage id={ruta.id} />
  }

  const { seccion, id } = ruta
  const props = { notificar }

  return (
    <div className={`layout ${menuFijo ? 'menu-fijo' : ''}`}>
      <aside className="sidebar">
        <div className="marca">
          <span className="marca-logo" aria-hidden="true">+</span>
          <span className="etiqueta">Salud Integral <small>Gestión clínica</small></span>
        </div>

        <nav>
          {SECCIONES.map((s) => (
            <a
              key={s.id} href={`#/${s.id}`} className={seccion === s.id ? 'activo' : ''}
              aria-current={seccion === s.id ? 'page' : undefined} aria-label={s.etiqueta} title={s.etiqueta}
            >
              <span className="nav-icono"><Icon name={s.icono} size={20} /></span>
              <span className="etiqueta">{s.etiqueta}</span>
            </a>
          ))}
        </nav>

        <button className="sidebar-toggle" onClick={alternarMenu} aria-label={menuFijo ? 'Contraer menú' : 'Fijar menú abierto'}>
          <span className="nav-icono"><Icon name={menuFijo ? 'contraer' : 'expandir'} size={18} /></span>
          <span className="etiqueta">{menuFijo ? 'Contraer' : 'Fijar abierto'}</span>
        </button>
      </aside>

      <main className="contenido" key={`${seccion}/${id ?? ''}`}>
        {seccion === 'inicio' && <InicioPage {...props} />}
        {seccion === 'citas' && <CitasPage {...props} />}
        {seccion === 'pacientes' && (id ? <ExpedientePage id={id} {...props} /> : <PacientesPage {...props} />)}
        {seccion === 'consultas' && <ConsultasPage {...props} />}
        {seccion === 'recetas' && <RecetasPage {...props} />}
        {seccion === 'medicos' && <MedicosPage {...props} />}
        {seccion === 'auditoria' && <AuditoriaPage />}
      </main>

      {toast && (
        <div className={`toast toast-${toast.tipo}`} role={toast.tipo === 'error' ? 'alert' : 'status'}>
          <Icon name={toast.tipo === 'error' ? 'alert' : 'check'} size={16} /> {toast.texto}
        </div>
      )}
    </div>
  )
}
