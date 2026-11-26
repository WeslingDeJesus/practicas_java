import L from 'leaflet'
import { useEffect, useRef } from 'react'

const CENTRO_RD = [18.85, -70.2]

/** Contenido de un popup construido con nodos DOM (nunca HTML de los datos). */
function popupDom({ titulo, lineas = [], enlace }) {
  const div = document.createElement('div')
  div.className = 'popup-mapa'
  const h = document.createElement('strong')
  h.textContent = titulo
  div.appendChild(h)
  lineas.filter(Boolean).forEach((l) => {
    const p = document.createElement('span')
    p.textContent = l
    div.appendChild(p)
  })
  if (enlace) {
    const a = document.createElement('a')
    a.href = enlace.url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.textContent = enlace.texto
    div.appendChild(a)
  }
  return div
}

/**
 * Mapa de OpenStreetMap (Leaflet).
 * marcadores: [{ id, lat, lng, titulo, etiqueta?, tipo?, popup?: { titulo, lineas, enlace }, alClic? }]
 * seleccionado: id del marcador al que se acerca el mapa · ubicacion: { lat, lng } del usuario
 * alClic(lat, lng): para elegir coordenadas haciendo clic (formularios)
 */
export default function Mapa({ marcadores = [], seleccionado, ubicacion, alClic, alto = 440, zoomInicial = 8 }) {
  const contenedor = useRef(null)
  const mapa = useRef(null)
  const capa = useRef(null)
  const capaUsuario = useRef(null)
  const ajustado = useRef(false)

  useEffect(() => {
    const m = L.map(contenedor.current, { scrollWheelZoom: false, zoomControl: true }).setView(CENTRO_RD, zoomInicial)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>',
    }).addTo(m)
    capa.current = L.layerGroup().addTo(m)
    capaUsuario.current = L.layerGroup().addTo(m)
    m.on('focus', () => m.scrollWheelZoom.enable())
    m.on('blur', () => m.scrollWheelZoom.disable())
    mapa.current = m
    return () => {
      m.remove()
      mapa.current = null
      ajustado.current = false
    }
  }, [zoomInicial])

  useEffect(() => {
    const m = mapa.current
    if (!m || !alClic) return undefined
    const f = (e) => alClic(e.latlng.lat, e.latlng.lng)
    m.on('click', f)
    return () => m.off('click', f)
  }, [alClic])

  useEffect(() => {
    const m = mapa.current
    if (!m) return
    capa.current.clearLayers()
    const validos = marcadores.filter((mk) => Number.isFinite(Number(mk.lat)) && Number.isFinite(Number(mk.lng)))
    validos.forEach((mk) => {
      const icono = L.divIcon({
        className: 'pin-mapa',
        html: `<span class="pin ${mk.tipo ?? ''} ${mk.id === seleccionado ? 'activo' : ''}"></span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -26],
      })
      const marcador = L.marker([Number(mk.lat), Number(mk.lng)], { icon: icono, title: mk.titulo, keyboard: true }).addTo(capa.current)
      if (mk.etiqueta) marcador.bindTooltip(mk.etiqueta, { direction: 'top', offset: [0, -26] })
      if (mk.popup) marcador.bindPopup(popupDom(mk.popup))
      if (mk.alClic) marcador.on('click', mk.alClic)
      if (mk.id === seleccionado && mk.popup) setTimeout(() => marcador.openPopup(), 300)
    })
    if (!ajustado.current && validos.length > 1) {
      m.fitBounds(L.latLngBounds(validos.map((mk) => [Number(mk.lat), Number(mk.lng)])), { padding: [40, 40], maxZoom: 15 })
      ajustado.current = true
    } else if (!ajustado.current && validos.length === 1) {
      m.setView([Number(validos[0].lat), Number(validos[0].lng)], 16)
      ajustado.current = true
    }
  }, [marcadores, seleccionado])

  useEffect(() => {
    const m = mapa.current
    const sel = marcadores.find((mk) => mk.id === seleccionado)
    if (m && sel) m.flyTo([Number(sel.lat), Number(sel.lng)], Math.max(m.getZoom(), 16), { duration: 0.8 })
  }, [seleccionado, marcadores])

  useEffect(() => {
    const m = mapa.current
    if (!m) return
    capaUsuario.current.clearLayers()
    if (ubicacion) {
      L.circleMarker([ubicacion.lat, ubicacion.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 })
        .bindTooltip('Tu ubicación', { direction: 'top' })
        .addTo(capaUsuario.current)
    }
  }, [ubicacion])

  return <div ref={contenedor} className="mapa" style={{ height: alto }} role="region" aria-label="Mapa" tabIndex={0} />
}

