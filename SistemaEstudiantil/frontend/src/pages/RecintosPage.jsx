import { useCallback, useEffect, useMemo, useState } from 'react'
import { aulaService, campusService, edificioService, leerError, recintoService } from '../api/servicio'
import { Alerta, BotonesConfirmar, Buscador, Campo, Cargando, ErrorCarga } from '../components/Campo'
import Icon from '../components/Icon'
import Mapa from '../components/Mapa'
import Modal from '../components/Modal'
import { TIPOS_AULA } from '../utils/formato'
import { enlaceRuta } from '../utils/geo'
import { limpiarNulos, numeroONulo, ROL, useDatos, useFormulario, useRetardo, useSesion } from '../utils/hooks'

const redondear = (v) => Math.round(v * 1e7) / 1e7

/** Búsqueda de dirección (Nominatim) + clic en el mapa para fijar las coordenadas. */
function SelectorUbicacion({ lat, lng, onElegir, centro }) {
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState('')
  const buscar = async () => {
    setBuscando(true)
    setError('')
    try {
      setResultados(await campusService.geocodificar(q))
    } catch (err) {
      setError(leerError(err).mensaje)
    } finally {
      setBuscando(false)
    }
  }
  const elegirPunto = useCallback((la, ln) => onElegir(redondear(la), redondear(ln)), [onElegir])
  const marcadores = useMemo(() => {
    const m = []
    if (centro) m.push({ id: 'centro', lat: centro.lat, lng: centro.lng, tipo: 'principal', etiqueta: centro.titulo })
    if (lat !== '' && lng !== '' && lat != null) m.push({ id: 'punto', lat, lng, tipo: 'nuevo', etiqueta: 'Ubicación elegida' })
    return m
  }, [lat, lng, centro])

  return (
    <div className="form">
      <div className="fila" style={{ gridTemplateColumns: '1fr auto', alignItems: 'end' }}>
        <Campo label="Buscar dirección o lugar (OpenStreetMap)">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: Av. 27 de Febrero, Santo Domingo"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); buscar() } }} />
        </Campo>
        <button type="button" className="btn btn-secundario" onClick={buscar} disabled={buscando || q.trim().length < 3}>
          <Icon name="search" size={16} /> {buscando ? 'Buscando…' : 'Buscar'}
        </button>
      </div>
      {error && <Alerta>{error}</Alerta>}
      {resultados && (resultados.length === 0 ? <p className="texto-suave texto-chico">Sin resultados.</p> : (
        <ul className="resultados-geo">
          {resultados.map((r) => (
            <li key={`${r.latitud},${r.longitud}`}><button type="button" onClick={() => { onElegir(redondear(r.latitud), redondear(r.longitud), r.nombre); setResultados(null) }}>{r.nombre}</button></li>
          ))}
        </ul>
      ))}
      <Mapa marcadores={marcadores} alClic={elegirPunto} alto={260} />
      <small className="texto-suave">Haz clic en el mapa para fijar el punto exacto.</small>
    </div>
  )
}

function RecintoForm({ recinto, onGuardado, onCancelar }) {
  const editando = Boolean(recinto?.id)
  const { form, cambiar, asignar, errores, mensaje, guardando, enviar } = useFormulario(
    { codigo: '', nombre: '', direccion: '', ciudad: '', provincia: '', telefono: '', email: '', horario: '', descripcion: '', latitud: '', longitud: '', esPrincipal: false, activo: true, ...limpiarNulos(recinto) },
    (f) => {
      const cuerpo = { ...f, latitud: numeroONulo(f.latitud), longitud: numeroONulo(f.longitud) }
      return editando ? recintoService.actualizar(recinto.id, cuerpo) : recintoService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const elegir = useCallback(async (lat, lng, nombre) => {
    asignar('latitud', lat)
    asignar('longitud', lng)
    if (nombre) return
    try {
      const lugar = await campusService.inversa(lat, lng)
      if (lugar?.nombre) asignar('direccion', lugar.nombre.split(',').slice(0, 3).join(',').slice(0, 200))
    } catch { /* sin conexión al servicio de mapas: se conserva la dirección escrita */ }
  }, [asignar])
  const input = (name, props = {}) => <input name={name} value={form[name]} onChange={cambiar} {...props} />

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Código *" error={errores.codigo}>{input('codigo', { maxLength: 10, autoFocus: true, placeholder: 'SD' })}</Campo>
        <Campo label="Nombre *" error={errores.nombre}>{input('nombre', { maxLength: 120 })}</Campo>
      </div>
      <Campo label="Dirección *" error={errores.direccion}>{input('direccion', { maxLength: 200 })}</Campo>
      <div className="fila fila-3">
        <Campo label="Ciudad *" error={errores.ciudad}>{input('ciudad', { maxLength: 80 })}</Campo>
        <Campo label="Provincia" error={errores.provincia}>{input('provincia', { maxLength: 80 })}</Campo>
        <Campo label="Teléfono" error={errores.telefono}>{input('telefono', { maxLength: 20 })}</Campo>
      </div>
      <div className="fila">
        <Campo label="Correo" error={errores.email}>{input('email', { type: 'email', maxLength: 120 })}</Campo>
        <Campo label="Horario" error={errores.horario}>{input('horario', { maxLength: 200 })}</Campo>
      </div>
      <Campo label="Descripción" error={errores.descripcion}><textarea name="descripcion" rows={2} value={form.descripcion} onChange={cambiar} /></Campo>
      <p className="form-seccion">Ubicación</p>
      <SelectorUbicacion lat={form.latitud} lng={form.longitud} onElegir={elegir} />
      <div className="fila">
        <Campo label="Latitud *" error={errores.latitud}>{input('latitud', { inputMode: 'decimal' })}</Campo>
        <Campo label="Longitud *" error={errores.longitud}>{input('longitud', { inputMode: 'decimal' })}</Campo>
      </div>
      <div className="fila">
        <label className="interruptor"><input type="checkbox" name="esPrincipal" checked={form.esPrincipal} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Sede principal</strong></span></label>
        <label className="interruptor"><input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Activo</strong></span></label>
      </div>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear recinto'}</button>
      </footer>
    </form>
  )
}

function EdificioForm({ edificio, recinto, onGuardado, onCancelar }) {
  const editando = Boolean(edificio?.id)
  const { form, cambiar, asignar, errores, mensaje, guardando, enviar } = useFormulario(
    { codigo: '', nombre: '', descripcion: '', pisos: 1, latitud: '', longitud: '', activo: true, ...limpiarNulos(edificio), recintoId: recinto.id },
    (f) => {
      const cuerpo = { ...f, pisos: numeroONulo(f.pisos), latitud: numeroONulo(f.latitud), longitud: numeroONulo(f.longitud) }
      return editando ? edificioService.actualizar(edificio.id, cuerpo) : edificioService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  const elegir = useCallback((lat, lng) => { asignar('latitud', lat); asignar('longitud', lng) }, [asignar])
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila fila-3">
        <Campo label="Código *" error={errores.codigo}><input name="codigo" value={form.codigo} onChange={cambiar} maxLength={10} autoFocus /></Campo>
        <Campo label="Nombre *" error={errores.nombre}><input name="nombre" value={form.nombre} onChange={cambiar} maxLength={120} /></Campo>
        <Campo label="Pisos" error={errores.pisos}><input type="number" name="pisos" min={1} max={50} value={form.pisos} onChange={cambiar} /></Campo>
      </div>
      <Campo label="Descripción" error={errores.descripcion}><input name="descripcion" value={form.descripcion} onChange={cambiar} maxLength={255} /></Campo>
      <p className="form-seccion">Ubicación dentro del recinto <small className="texto-suave">opcional</small></p>
      <SelectorUbicacion lat={form.latitud} lng={form.longitud} onElegir={elegir}
        centro={{ lat: recinto.latitud, lng: recinto.longitud, titulo: recinto.nombre }} />
      <label className="interruptor"><input type="checkbox" name="activo" checked={form.activo} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Activo</strong></span></label>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear edificio'}</button>
      </footer>
    </form>
  )
}

function AulaForm({ aula, edificios, onGuardado, onCancelar }) {
  const editando = Boolean(aula?.id)
  const { form, cambiar, errores, mensaje, guardando, enviar } = useFormulario(
    { edificioId: edificios[0]?.id ?? '', codigo: '', nombre: '', tipo: 'AULA', capacidad: 30, piso: 1, recursos: '', accesible: true, activa: true, ...limpiarNulos(aula) },
    (f) => {
      const cuerpo = { ...f, edificioId: numeroONulo(f.edificioId), capacidad: numeroONulo(f.capacidad), piso: numeroONulo(f.piso) }
      return editando ? aulaService.actualizar(aula.id, cuerpo) : aulaService.crear(cuerpo)
    },
    (g) => onGuardado(g, editando),
  )
  return (
    <form className="form" onSubmit={enviar} noValidate>
      <Alerta>{mensaje}</Alerta>
      <div className="fila">
        <Campo label="Edificio *" error={errores.edificioId}>
          <select name="edificioId" value={form.edificioId} onChange={cambiar}>
            {edificios.map((e) => <option key={e.id} value={e.id}>{e.codigo} · {e.nombre} ({e.pisos} pisos)</option>)}
          </select>
        </Campo>
        <Campo label="Tipo" error={errores.tipo}>
          <select name="tipo" value={form.tipo} onChange={cambiar}>{Object.entries(TIPOS_AULA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </Campo>
      </div>
      <div className="fila">
        <Campo label="Código *" error={errores.codigo}><input name="codigo" value={form.codigo} onChange={cambiar} maxLength={12} placeholder="A-101" autoFocus /></Campo>
        <Campo label="Nombre *" error={errores.nombre}><input name="nombre" value={form.nombre} onChange={cambiar} maxLength={120} /></Campo>
      </div>
      <div className="fila">
        <Campo label="Capacidad *" error={errores.capacidad}><input type="number" name="capacidad" min={1} max={1000} value={form.capacidad} onChange={cambiar} /></Campo>
        <Campo label="Piso" error={errores.piso}><input type="number" name="piso" min={0} value={form.piso} onChange={cambiar} /></Campo>
      </div>
      <Campo label="Recursos" error={errores.recursos}><input name="recursos" value={form.recursos} onChange={cambiar} maxLength={255} placeholder="Proyector, aire acondicionado…" /></Campo>
      <div className="fila">
        <label className="interruptor"><input type="checkbox" name="accesible" checked={form.accesible} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Accesible</strong><small className="texto-suave">Movilidad reducida</small></span></label>
        <label className="interruptor"><input type="checkbox" name="activa" checked={form.activa} onChange={cambiar} /><span className="interruptor-pista" aria-hidden="true" /><span><strong>Activa</strong></span></label>
      </div>
      <footer className="form-acciones">
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear aula'}</button>
      </footer>
    </form>
  )
}

export default function RecintosPage({ notificar, params }) {
  const { es } = useSesion()
  const admin = es(ROL.ADMIN)
  const { datos: recintos, error, recargar } = useDatos(() => recintoService.listar({ activos: !admin }), [admin])
  const [ubicacion, setUbicacion] = useState(null)
  const [distancias, setDistancias] = useState({})
  const [localizando, setLocalizando] = useState(false)
  const [recintoId, setRecintoId] = useState(null)
  const [edificioSel, setEdificioSel] = useState(null)
  const [buscarAula, setBuscarAula] = useState('')
  const q = useRetardo(buscarAula)
  const { datos: aulasEncontradas } = useDatos(() => (q.trim().length >= 2 ? aulaService.listar({ buscar: q.trim(), activas: !admin }) : Promise.resolve(null)), [q])
  const { datos: detalle, recargar: recargarDetalle } = useDatos(() => (recintoId ? recintoService.obtener(recintoId) : Promise.resolve(null)), [recintoId])
  const [modal, setModal] = useState(null) // { tipo, datos }
  const [porEliminar, setPorEliminar] = useState(null)

  // Enlace desde "Mi horario": #/recintos?aula=7
  useEffect(() => {
    if (!params?.aula) return
    aulaService.obtener(params.aula).then((a) => { setRecintoId(a.recintoId); setEdificioSel(a.edificioId) }).catch(() => {})
  }, [params?.aula])

  const localizar = () => {
    if (!navigator.geolocation) {
      notificar('Tu navegador no permite obtener la ubicación', 'error')
      return
    }
    setLocalizando(true)
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const punto = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      setUbicacion(punto)
      try {
        const cercanos = await recintoService.cercanos(punto.lat, punto.lng, 20)
        setDistancias(Object.fromEntries(cercanos.map((r) => [r.id, r.distanciaKm])))
        if (cercanos[0]) {
          setRecintoId(cercanos[0].id)
          notificar(`El recinto más cercano es ${cercanos[0].nombre} (${cercanos[0].distanciaKm} km)`)
        }
      } catch (err) {
        notificar(leerError(err).mensaje, 'error')
      } finally {
        setLocalizando(false)
      }
    }, () => {
      setLocalizando(false)
      notificar('No se pudo obtener tu ubicación. Revisa los permisos del navegador', 'error')
    }, { enableHighAccuracy: true, timeout: 10000 })
  }

  const ordenados = useMemo(() => [...(recintos ?? [])].sort((a, b) =>
    (distancias[a.id] ?? Infinity) - (distancias[b.id] ?? Infinity) || (b.esPrincipal ? 1 : 0) - (a.esPrincipal ? 1 : 0)), [recintos, distancias])

  const marcadores = useMemo(() => {
    const m = (recintos ?? []).map((r) => ({
      id: `r-${r.id}`, lat: r.latitud, lng: r.longitud, tipo: r.esPrincipal ? 'principal' : '', etiqueta: r.nombre,
      popup: { titulo: r.nombre, lineas: [r.direccion, `${r.ciudad}${r.provincia ? `, ${r.provincia}` : ''}`, r.telefono && `Tel. ${r.telefono}`, `${r.edificios} edificios · ${r.aulas} aulas`],
        enlace: { url: enlaceRuta({ lat: r.latitud, lng: r.longitud }, ubicacion), texto: 'Cómo llegar' } },
      alClic: () => { setRecintoId(r.id); setEdificioSel(null) },
    }))
    detalle?.listaEdificios?.forEach((e) => m.push({
      id: `e-${e.id}`, lat: e.latitud, lng: e.longitud, tipo: 'edificio', etiqueta: `${e.codigo} · ${e.nombre}`,
      popup: { titulo: `${e.nombre} (${e.codigo})`, lineas: [e.descripcion, `${e.pisos} pisos · ${e.aulas} aulas`] },
      alClic: () => setEdificioSel(e.id),
    }))
    return m
  }, [recintos, detalle, ubicacion])

  const seleccionado = edificioSel ? `e-${edificioSel}` : recintoId ? `r-${recintoId}` : null
  const aulasVisibles = detalle?.listaAulas?.filter((a) => !edificioSel || a.edificioId === edificioSel) ?? []

  const eliminar = async () => {
    const { tipo, datos } = porEliminar
    setPorEliminar(null)
    try {
      if (tipo === 'recinto') { await recintoService.eliminar(datos.id); setRecintoId(null); recargar() }
      if (tipo === 'edificio') { await edificioService.eliminar(datos.id); recargarDetalle() }
      if (tipo === 'aula') { await aulaService.eliminar(datos.id); recargarDetalle() }
      notificar('Eliminado')
    } catch (err) {
      notificar(leerError(err).mensaje, 'error')
    }
  }
  const alGuardar = (texto) => () => { setModal(null); notificar(texto); recargar(); recargarDetalle() }

  return (
    <>
      <header className="cabecera">
        <div><h1>Recintos y aulas</h1><p className="texto-suave">Ubicación de cada recinto, sus edificios y aulas · mapa de OpenStreetMap</p></div>
        <div className="cabecera-acciones">
          <button className="btn btn-secundario" onClick={localizar} disabled={localizando}><Icon name="locate" size={16} /> {localizando ? 'Ubicando…' : 'Recinto más cercano'}</button>
          {admin && <button className="btn btn-primario" onClick={() => setModal({ tipo: 'recinto', datos: {} })}><Icon name="plus" size={17} /> Nuevo recinto</button>}
        </div>
      </header>
      {error && <ErrorCarga mensaje={error} onReintentar={recargar} />}
      {!recintos && !error && <Cargando />}
      {recintos && (
        <div className="grid-3-1">
          <div className="form">
            <Mapa marcadores={marcadores} seleccionado={seleccionado} ubicacion={ubicacion} alto={460} />
            {detalle && (
              <section className="tarjeta panel">
                <div className="panel-titulo">
                  <div>
                    <h3>{detalle.nombre}</h3>
                    <p className="texto-suave">{detalle.direccion}, {detalle.ciudad}</p>
                  </div>
                  <div className="cabecera-acciones">
                    <a className="btn btn-secundario btn-chico" href={enlaceRuta({ lat: detalle.latitud, lng: detalle.longitud }, ubicacion)} target="_blank" rel="noopener noreferrer"><Icon name="navigation" size={14} /> Cómo llegar</a>
                    {admin && <>
                      <button className="btn-icono" onClick={() => setModal({ tipo: 'recinto', datos: detalle })} aria-label="Editar recinto"><Icon name="edit" size={16} /></button>
                      <button className="btn-icono peligro" onClick={() => setPorEliminar({ tipo: 'recinto', datos: detalle })} aria-label="Eliminar recinto"><Icon name="trash" size={16} /></button>
                    </>}
                  </div>
                </div>
                <dl className="rejilla-datos">
                  <div className="dato"><dt>Teléfono</dt><dd>{detalle.telefono ?? '—'}</dd></div>
                  <div className="dato"><dt>Correo</dt><dd>{detalle.email ?? '—'}</dd></div>
                  <div className="dato"><dt>Horario</dt><dd>{detalle.horario ?? '—'}</dd></div>
                  <div className="dato"><dt>Capacidad</dt><dd>{detalle.capacidadTotal} puestos en {detalle.aulas} aulas</dd></div>
                </dl>
                {detalle.descripcion && <p className="texto-suave mt">{detalle.descripcion}</p>}

                <div className="separador" />
                <div className="panel-titulo">
                  <h3>Edificios</h3>
                  {admin && <button className="btn-enlace" onClick={() => setModal({ tipo: 'edificio', datos: {} })}>+ Edificio</button>}
                </div>
                <div className="etiquetas">
                  <button className={`chip chip-accion ${!edificioSel ? 'activo' : ''}`} onClick={() => setEdificioSel(null)}>Todos</button>
                  {detalle.listaEdificios.map((e) => (
                    <span key={e.id} className="etiquetas">
                      <button className="chip chip-accion" onClick={() => setEdificioSel(e.id)} aria-pressed={edificioSel === e.id}>
                        {e.codigo} · {e.nombre}
                      </button>
                      {admin && edificioSel === e.id && <>
                        <button className="btn-icono" onClick={() => setModal({ tipo: 'edificio', datos: e })} aria-label="Editar edificio"><Icon name="edit" size={14} /></button>
                        <button className="btn-icono peligro" onClick={() => setPorEliminar({ tipo: 'edificio', datos: e })} aria-label="Eliminar edificio"><Icon name="trash" size={14} /></button>
                      </>}
                    </span>
                  ))}
                </div>
                <div className="panel-titulo mt">
                  <h3>Aulas {edificioSel && `· ${detalle.listaEdificios.find((e) => e.id === edificioSel)?.nombre}`}</h3>
                  {admin && detalle.listaEdificios.length > 0 && <button className="btn-enlace" onClick={() => setModal({ tipo: 'aula', datos: edificioSel ? { edificioId: edificioSel } : {} })}>+ Aula</button>}
                </div>
                <table className="tabla tabla-compacta">
                  <thead><tr><th>Aula</th><th>Tipo</th><th className="num">Capacidad</th><th className="num">Piso</th><th>Recursos</th>{admin && <th />}</tr></thead>
                  <tbody>
                    {aulasVisibles.map((a) => (
                      <tr key={a.id} className={a.activa ? '' : 'fila-inactiva'}>
                        <td><strong>{a.codigo}</strong> {a.nombre}<br /><small className="texto-suave">{a.edificioNombre}{a.accesible ? ' · accesible' : ''}</small></td>
                        <td>{TIPOS_AULA[a.tipo]}</td>
                        <td className="num">{a.capacidad}</td>
                        <td className="num">{a.piso}</td>
                        <td><small>{a.recursos ?? '—'}</small></td>
                        {admin && <td className="acciones">
                          <button className="btn-icono" onClick={() => setModal({ tipo: 'aula', datos: a })} aria-label={`Editar ${a.codigo}`}><Icon name="edit" size={15} /></button>
                          <button className="btn-icono peligro" onClick={() => setPorEliminar({ tipo: 'aula', datos: a })} aria-label={`Eliminar ${a.codigo}`}><Icon name="trash" size={15} /></button>
                        </td>}
                      </tr>
                    ))}
                    {aulasVisibles.length === 0 && <tr><td colSpan={6} className="texto-suave">Sin aulas registradas.</td></tr>}
                  </tbody>
                </table>
              </section>
            )}
          </div>

          <aside className="form">
            <Buscador valor={buscarAula} onCambio={setBuscarAula} placeholder="Buscar aula (A-101, laboratorio…)" />
            {aulasEncontradas && (
              <section className="tarjeta panel">
                <h3>Aulas encontradas</h3>
                {aulasEncontradas.length === 0 ? <p className="texto-suave">Sin coincidencias.</p> : (
                  <ul className="lista-simple">
                    {aulasEncontradas.slice(0, 8).map((a) => (
                      <li key={a.id} className="fila-lista">
                        <button className="btn-enlace" style={{ textAlign: 'left' }} onClick={() => { setRecintoId(a.recintoId); setEdificioSel(a.edificioId); setBuscarAula('') }}>
                          <strong>{a.codigo}</strong> {a.nombre}<br /><small className="texto-suave">{a.edificioNombre}, piso {a.piso} · {a.recintoNombre}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            <div className="lista-recintos">
              {ordenados.map((r) => (
                <button key={r.id} className={`recinto-item ${r.id === recintoId ? 'activo' : ''}`} onClick={() => { setRecintoId(r.id); setEdificioSel(null) }}>
                  <span className="fila-titulo">
                    <strong>{r.nombre}</strong>
                    {distancias[r.id] != null && <span className="distancia">{distancias[r.id]} km</span>}
                  </span>
                  <span className="texto-suave texto-chico">{r.direccion}, {r.ciudad}</span>
                  <span className="texto-suave texto-chico">{r.edificios} edificios · {r.aulas} aulas{r.esPrincipal ? ' · Sede principal' : ''}{!r.activo ? ' · Inactivo' : ''}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {modal?.tipo === 'recinto' && (
        <Modal titulo={modal.datos.id ? `Editar ${modal.datos.nombre}` : 'Nuevo recinto'} ancho="grande" onClose={() => setModal(null)}>
          <RecintoForm recinto={modal.datos} onCancelar={() => setModal(null)} onGuardado={(g, edit) => { alGuardar(edit ? 'Recinto actualizado' : 'Recinto creado')(); setRecintoId(g.id) }} />
        </Modal>
      )}
      {modal?.tipo === 'edificio' && detalle && (
        <Modal titulo={modal.datos.id ? `Editar ${modal.datos.nombre}` : `Nuevo edificio · ${detalle.nombre}`} ancho="grande" onClose={() => setModal(null)}>
          <EdificioForm edificio={modal.datos} recinto={detalle} onCancelar={() => setModal(null)} onGuardado={(_, edit) => alGuardar(edit ? 'Edificio actualizado' : 'Edificio creado')()} />
        </Modal>
      )}
      {modal?.tipo === 'aula' && detalle && (
        <Modal titulo={modal.datos.id ? `Editar ${modal.datos.codigo}` : `Nueva aula · ${detalle.nombre}`} onClose={() => setModal(null)}>
          <AulaForm aula={modal.datos} edificios={detalle.listaEdificios} onCancelar={() => setModal(null)} onGuardado={(_, edit) => alGuardar(edit ? 'Aula actualizada' : 'Aula creada')()} />
        </Modal>
      )}
      {porEliminar && (
        <Modal titulo="Confirmar eliminación" onClose={() => setPorEliminar(null)}>
          <p className="confirmar">¿Eliminar {porEliminar.tipo === 'recinto' ? 'el recinto' : porEliminar.tipo === 'edificio' ? 'el edificio' : 'el aula'} <strong>{porEliminar.datos.nombre ?? porEliminar.datos.codigo}</strong>?</p>
          <BotonesConfirmar onCancelar={() => setPorEliminar(null)} onConfirmar={eliminar} />
        </Modal>
      )}
    </>
  )
}
