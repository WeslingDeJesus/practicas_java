import { useState } from 'react'
import { authService } from '../api/servicio'
import { useFormulario } from '../utils/hooks'
import { Alerta, Campo } from './Campo'

/** Formulario de cambio de contraseña (voluntario o obligatorio tras una contraseña temporal). */
export default function CambioPassword({ onGuardado, onCancelar, textoCancelar = 'Cancelar' }) {
  const [confirmacionError, setConfirmacionError] = useState('')
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { actual: '', nueva: '', confirmar: '' },
    (f) => authService.cambiarPassword(f.actual, f.nueva),
    onGuardado,
  )

  const alEnviar = (e) => {
    e.preventDefault()
    if (form.nueva !== form.confirmar) {
      setConfirmacionError('Las contraseñas no coinciden')
      return
    }
    setConfirmacionError('')
    enviar()
  }

  return (
    <form className="form" onSubmit={alEnviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <Campo label="Contraseña actual" error={errores.actual}>
        <input type="password" name="actual" value={form.actual} onChange={cambiar} autoComplete="current-password" autoFocus />
      </Campo>
      <Campo label="Nueva contraseña" error={errores.nueva}>
        <input type="password" name="nueva" value={form.nueva} onChange={cambiar} autoComplete="new-password" maxLength={72} />
      </Campo>
      <Campo label="Confirmar nueva contraseña" error={confirmacionError}>
        <input type="password" name="confirmar" value={form.confirmar} onChange={cambiar} autoComplete="new-password" maxLength={72} />
      </Campo>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>{textoCancelar}</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Cambiar contraseña'}</button>
      </footer>
    </form>
  )
}
