import Icon from './Icon'

/** Muestra una sola vez el usuario y la contraseña temporal recién creados. */
export default function Credencial({ cuenta, aviso }) {
  if (aviso) return <div className="alerta">{aviso}</div>
  if (!cuenta) return null
  const copiar = () => navigator.clipboard?.writeText(`Usuario: ${cuenta.usuario}\nContraseña temporal: ${cuenta.passwordTemporal}`)
  return (
    <div className="credencial-box" role="status">
      <strong><Icon name="key" size={15} /> Cuenta de acceso creada</strong>
      <span>Usuario: <code>{cuenta.usuario}</code></span>
      <span>Contraseña temporal: <code>{cuenta.passwordTemporal}</code></span>
      <small className="texto-suave">Entrégala a la persona: se mostrará solo esta vez y deberá cambiarla al entrar.</small>
      <button type="button" className="btn-enlace" onClick={copiar} style={{ justifySelf: 'start' }}>Copiar datos</button>
    </div>
  )
}
