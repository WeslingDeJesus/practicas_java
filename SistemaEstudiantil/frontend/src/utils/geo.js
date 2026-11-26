/** Enlace "Cómo llegar" en OpenStreetMap (desde la ubicación del usuario si se conoce). */
export const enlaceRuta = (destino, origen) =>
  origen
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origen.lat}%2C${origen.lng}%3B${destino.lat}%2C${destino.lng}`
    : `https://www.openstreetmap.org/?mlat=${destino.lat}&mlon=${destino.lng}#map=17/${destino.lat}/${destino.lng}`
