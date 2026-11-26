import { useEffect } from 'react'
import Icon from './Icon'

/** Diálogo modal. `ancho` = 'normal' | 'grande' para formularios extensos. */
export default function Modal({ titulo, subtitulo, onClose, ancho = 'normal', children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.classList.add('sin-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('sin-scroll')
    }
  }, [onClose])

  return (
    <div className="modal-fondo" onMouseDown={onClose}>
      <div className={`modal modal-${ancho}`} role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div>
            <h2>{titulo}</h2>
            {subtitulo && <p className="texto-suave">{subtitulo}</p>}
          </div>
          <button className="btn-icono" onClick={onClose} aria-label="Cerrar"><Icon name="x" /></button>
        </header>
        {children}
      </div>
    </div>
  )
}
