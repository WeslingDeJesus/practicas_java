import Icon from './Icon'

/** Etiqueta + control + mensaje de error. El control va como hijo. */
export function Campo({ label, error, className = '', children }) {
  return (
    <label className={`campo ${error ? 'con-error' : ''} ${className}`}>
      <span>{label}</span>
      {children}
      {error && <small>{error}</small>}
    </label>
  )
}

export function Alerta({ children }) {
  return children ? <div className="alerta" role="alert">{children}</div> : null
}

export function Cargando() {
  return <div className="estado texto-suave">Cargando…</div>
}

export function Vacio({ icono = 'inbox', children }) {
  return (
    <div className="estado">
      <span className="estado-icono"><Icon name={icono} size={26} /></span>
      <p className="texto-suave">{children}</p>
    </div>
  )
}

export function ErrorCarga({ mensaje, onReintentar }) {
  return (
    <div className="estado">
      <p className="alerta">{mensaje}</p>
      {onReintentar && (
        <button className="btn btn-secundario" onClick={onReintentar}><Icon name="refresh" size={16} /> Reintentar</button>
      )}
    </div>
  )
}

export function Buscador({ valor, onCambio, placeholder }) {
  return (
    <div className="buscador">
      <Icon name="search" />
      <input type="search" placeholder={placeholder} value={valor} onChange={(e) => onCambio(e.target.value)} />
    </div>
  )
}

/** Diálogo de confirmación para acciones destructivas. */
export function BotonesConfirmar({ onCancelar, onConfirmar, texto = 'Eliminar', icono = 'trash' }) {
  return (
    <footer className="form-acciones">
      <button className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
      <button className="btn btn-peligro" onClick={onConfirmar}><Icon name={icono} size={16} /> {texto}</button>
    </footer>
  )
}
