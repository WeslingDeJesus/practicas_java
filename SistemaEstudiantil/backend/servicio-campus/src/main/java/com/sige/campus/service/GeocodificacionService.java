package com.sige.campus.service;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.sige.comun.error.ApiException;

/**
 * Geocodificación con Nominatim (OpenStreetMap): convierte una dirección en coordenadas y viceversa.
 * Respeta la política de uso del servicio público: User-Agent propio, una petición por segundo como máximo
 * y caché de las respuestas.
 */
@Service
public class GeocodificacionService {

    private static final Logger log = LoggerFactory.getLogger(GeocodificacionService.class);
    private static final ParameterizedTypeReference<List<Map<String, Object>>> LISTA = new ParameterizedTypeReference<>() { };
    private static final ParameterizedTypeReference<Map<String, Object>> MAPA = new ParameterizedTypeReference<>() { };
    private static final int MAX_CACHE = 500;

    private final RestClient rest;
    private final String pais;
    private final Map<String, Object> cache = new ConcurrentHashMap<>();
    private long ultimaPeticion;

    public GeocodificacionService(@Value("${sige.geo.nominatim-url}") String url,
            @Value("${sige.geo.user-agent}") String userAgent, @Value("${sige.geo.pais:do}") String pais) {
        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(Duration.ofSeconds(5));
        fabrica.setReadTimeout(Duration.ofSeconds(10));
        this.rest = RestClient.builder().baseUrl(url).requestFactory(fabrica)
                .defaultHeader("User-Agent", userAgent)
                .defaultHeader("Accept-Language", "es")
                .build();
        this.pais = pais;
    }

    /** Dirección o lugar → lista de { nombre, latitud, longitud, tipo }. */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> buscar(String consulta) {
        String q = consulta == null ? "" : consulta.trim();
        if (q.length() < 3) {
            throw ApiException.invalido("Escribe al menos 3 caracteres para buscar la dirección");
        }
        String clave = "b:" + q.toLowerCase();
        Object enCache = cache.get(clave);
        if (enCache != null) {
            return (List<Map<String, Object>>) enCache;
        }
        List<Map<String, Object>> respuesta = llamar(() -> rest.get()
                .uri(u -> u.path("/search").queryParam("q", q).queryParam("format", "jsonv2")
                        .queryParam("limit", 6).queryParam("countrycodes", pais).build())
                .retrieve().body(LISTA));
        List<Map<String, Object>> resultados = new ArrayList<>();
        for (Map<String, Object> r : respuesta == null ? List.<Map<String, Object>>of() : respuesta) {
            resultados.add(lugar(r));
        }
        guardar(clave, resultados);
        return resultados;
    }

    /** Coordenadas → dirección aproximada. */
    public Map<String, Object> inversa(double latitud, double longitud) {
        String clave = String.format("i:%.5f,%.5f", latitud, longitud);
        Object enCache = cache.get(clave);
        if (enCache != null) {
            @SuppressWarnings("unchecked")
            Map<String, Object> m = (Map<String, Object>) enCache;
            return m;
        }
        Map<String, Object> r = llamar(() -> rest.get()
                .uri(u -> u.path("/reverse").queryParam("lat", latitud).queryParam("lon", longitud)
                        .queryParam("format", "jsonv2").queryParam("zoom", 17).build())
                .retrieve().body(MAPA));
        if (r == null || r.containsKey("error")) {
            throw ApiException.noEncontrado("No se encontró una dirección para esas coordenadas");
        }
        Map<String, Object> lugar = lugar(r);
        guardar(clave, lugar);
        return lugar;
    }

    private static Map<String, Object> lugar(Map<String, Object> r) {
        Map<String, Object> l = new LinkedHashMap<>();
        l.put("nombre", r.get("display_name"));
        l.put("latitud", Double.valueOf(String.valueOf(r.get("lat"))));
        l.put("longitud", Double.valueOf(String.valueOf(r.get("lon"))));
        l.put("tipo", r.get("type"));
        return l;
    }

    /** Una petición por segundo como máximo (política de Nominatim). */
    private synchronized <T> T llamar(java.util.function.Supplier<T> peticion) {
        long espera = 1100 - (System.currentTimeMillis() - ultimaPeticion);
        if (espera > 0) {
            try {
                Thread.sleep(espera);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        try {
            return peticion.get();
        } catch (RestClientException e) {
            log.warn("Nominatim no respondió: {}", e.getMessage());
            throw ApiException.noDisponible("El servicio de mapas no está disponible. Revisa la conexión a internet");
        } finally {
            ultimaPeticion = System.currentTimeMillis();
        }
    }

    private void guardar(String clave, Object valor) {
        if (cache.size() >= MAX_CACHE) {
            cache.clear();
        }
        cache.put(clave, valor);
    }
}
