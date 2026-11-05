import { useCallback, useState } from 'react'
import { leerError, recetaService } from '../api/clinicaService'
import { BotonesConfirmar, Buscador, Cargando, ErrorCarga, Vacio } from '../components/Campo'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import ModalesClinicos from '../components/ModalesClinicos'
import RecetaTarjeta from '../components/RecetaTarjeta'
import { folio, nombreCompleto } from '../utils/formato'
import { useDatos, useRetardo } from '../utils/hooks'

export default function RecetasPage({ notificar }) {
  const [busqueda, setBusqueda] = useState('')
  const q = useRetardo(busqueda)
  const { datos: recetas, error, cargando, recargar } = useDatos(() => recetaService.listar({ q }), [q])
  const [modal, setModal] = useState(null)
  const [porAnular, setPorAnular] = useState(null)
  const cerrarAnular = useCallback(() => setPorAnular(null), [])

  const anular = async () => {
    try {
      await recetaService.eliminar(porAnular.id)
      notificar(`Receta #${folio(porAnular.id)} anulada`)
      recargar()
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    } finally {
      setPorAnular(null)
    }
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Recetas</h1>
          <p className="texto-suave">Recetas emitidas, listas para imprimir</p>
        </div>
        <button className="btn btn-primario" onClick={() => setModal({ tipo: 'receta' })}>
          <Icon name="plus" size={17} /> Nueva receta
        </button>
      </header>

      <Buscador valor={busqueda} onCambio={setBusqueda} placeholder="Buscar por paciente, cédula o medicamento…" />

      {error ? <ErrorCarga mensaje={error} onReintentar={recargar} />
        : !recetas && cargando ? <Cargando />
          : recetas.length === 0 ? <Vacio icono="pill">{q ? 'Ninguna receta coincide con la búsqueda.' : 'Aún no hay recetas emitidas.'}</Vacio>
            : (
              <div className="rejilla-recetas">
                {recetas.map((r) => <RecetaTarjeta key={r.id} receta={r} mostrarPaciente onAnular={setPorAnular} />)}
              </div>
            )}

      <ModalesClinicos modal={modal} setModal={setModal} notificar={notificar} onCambio={recargar} />

      {porAnular && (
        <Modal titulo="Anular receta" onClose={cerrarAnular}>
          <p className="confirmar">
            ¿Anular la receta <strong>#{folio(porAnular.id)}</strong> de <strong>{nombreCompleto(porAnular.paciente)}</strong>?
            Dejará de estar disponible para imprimir y quedará registrado en la auditoría.
          </p>
          <BotonesConfirmar onCancelar={cerrarAnular} onConfirmar={anular} texto="Anular receta" icono="ban" />
        </Modal>
      )}
    </>
  )
}
