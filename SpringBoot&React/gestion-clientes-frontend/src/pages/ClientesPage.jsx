import { useCallback, useEffect, useState } from 'react'
import { clienteService, leerError } from '../api/clienteService'
import ClienteForm from '../components/ClienteForm'
import ClienteTabla from '../components/ClienteTabla'
import Icon from '../components/Icon'
import Modal from '../components/Modal'

export default function ClientesPage({ notificar }) {
  const [clientes, setClientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [formCliente, setFormCliente] = useState(null) // {} = nuevo, objeto = editar
  const [porEliminar, setPorEliminar] = useState(null)

  const cargar = useCallback(async (q) => {
    setCargando(true)
    try {
      setClientes(await clienteService.listar(q))
      setError('')
    } catch (err) {
      setError(leerError(err).mensaje)
    } finally {
      setCargando(false)
    }
  }, [])

  // Búsqueda con un pequeño retardo para no llamar al API en cada tecla
  useEffect(() => {
    const t = setTimeout(() => cargar(busqueda), 250)
    return () => clearTimeout(t)
  }, [busqueda, cargar])

  const cerrarForm = useCallback(() => setFormCliente(null), [])
  const cerrarEliminar = useCallback(() => setPorEliminar(null), [])

  const alGuardar = (cliente, editado) => {
    setFormCliente(null)
    notificar(editado ? 'Cliente actualizado' : 'Cliente creado')
    cargar(busqueda)
  }

  const confirmarEliminar = async () => {
    try {
      await clienteService.eliminar(porEliminar.id)
      notificar('Cliente eliminado')
      cargar(busqueda)
    } catch (err) {
      notificar(leerError(err).mensaje)
    } finally {
      setPorEliminar(null)
    }
  }

  return (
    <>
      <header className="cabecera">
        <div>
          <h1>Clientes</h1>
          <p className="texto-suave">
            {clientes.length} {clientes.length === 1 ? 'cliente' : 'clientes'}
            {busqueda ? ' encontrados' : ' registrados'}
          </p>
        </div>
        <button className="btn btn-primario" onClick={() => setFormCliente({})}>
          <Icon name="plus" size={17} /> Nuevo cliente
        </button>
      </header>

      <div className="buscador">
        <Icon name="search" />
        <input
          type="search"
          placeholder="Buscar por nombre, email o empresa…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {error ? (
        <div className="estado">
          <p className="alerta">{error}</p>
          <button className="btn btn-secundario" onClick={() => cargar(busqueda)}><Icon name="refresh" size={16} /> Reintentar</button>
        </div>
      ) : cargando && clientes.length === 0 ? (
        <div className="estado texto-suave">Cargando…</div>
      ) : clientes.length === 0 ? (
        <div className="estado">
          <span className="estado-icono"><Icon name="inbox" size={26} /></span>
          <p className="texto-suave">{busqueda ? 'Ningún cliente coincide con la búsqueda.' : 'Aún no hay clientes.'}</p>
        </div>
      ) : (
        <ClienteTabla clientes={clientes} onEditar={setFormCliente} onEliminar={setPorEliminar} />
      )}

      {formCliente && (
        <Modal titulo={formCliente.id ? 'Editar cliente' : 'Nuevo cliente'} onClose={cerrarForm}>
          <ClienteForm cliente={formCliente} onGuardado={alGuardar} onCancelar={cerrarForm} />
        </Modal>
      )}

      {porEliminar && (
        <Modal titulo="Eliminar cliente" onClose={cerrarEliminar}>
          <p className="confirmar">
            ¿Seguro que deseas eliminar a <strong>{porEliminar.nombre} {porEliminar.apellido}</strong>?
            La acción quedará registrada en la auditoría.
          </p>
          <footer className="form-acciones">
            <button className="btn btn-secundario" onClick={cerrarEliminar}>Cancelar</button>
            <button className="btn btn-peligro" onClick={confirmarEliminar}><Icon name="trash" size={16} /> Eliminar</button>
          </footer>
        </Modal>
      )}
    </>
  )
}
