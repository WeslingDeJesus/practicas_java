package com.sige.comun.cliente;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.loadbalancer.LoadBalancerClient;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;

/**
 * Llamadas REST entre microservicios. Localiza el servicio por nombre con el LoadBalancerClient
 * (lista fija en sige-comun.properties)
 * y reenvía el JWT de la petición en curso, de modo que el servicio llamado aplica los mismos permisos
 * que tendría el usuario.
 */
@Component
public class ClienteServicios {

    private static final Logger log = LoggerFactory.getLogger(ClienteServicios.class);
    private static final ParameterizedTypeReference<Map<String, Object>> MAPA = new ParameterizedTypeReference<>() { };
    private static final ParameterizedTypeReference<List<Map<String, Object>>> LISTA = new ParameterizedTypeReference<>() { };

    private final LoadBalancerClient balanceador;
    private final RestClient rest;

    public ClienteServicios(LoadBalancerClient balanceador) {
        this.balanceador = balanceador;
        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(Duration.ofSeconds(3));
        fabrica.setReadTimeout(Duration.ofSeconds(20));
        this.rest = RestClient.builder().requestFactory(fabrica).build();
    }

    public Map<String, Object> getMapa(String servicio, String ruta) {
        return llamar(servicio, ruta, () -> rest.get().uri(url(servicio, ruta)).headers(h -> autorizar(h)).retrieve().body(MAPA));
    }

    public List<Map<String, Object>> getLista(String servicio, String ruta) {
        return llamar(servicio, ruta, () -> rest.get().uri(url(servicio, ruta)).headers(h -> autorizar(h)).retrieve().body(LISTA));
    }

    public Map<String, Object> post(String servicio, String ruta, Object cuerpo) {
        return llamar(servicio, ruta, () -> rest.post().uri(url(servicio, ruta)).headers(h -> autorizar(h))
                .body(cuerpo).retrieve().body(MAPA));
    }

    private URI url(String servicio, String ruta) {
        ServiceInstance instancia = balanceador.choose(servicio);
        if (instancia == null) {
            throw ApiException.noDisponible("El servicio " + servicio + " no está disponible en este momento");
        }
        return URI.create(instancia.getUri().toString() + ruta);
    }

    private static void autorizar(org.springframework.http.HttpHeaders h) {
        Contexto.token().ifPresent(h::setBearerAuth);
    }

    private <T> T llamar(String servicio, String ruta, java.util.function.Supplier<T> llamada) {
        try {
            return llamada.get();
        } catch (RestClientResponseException e) {
            // Propaga el error del otro servicio con su mensaje ({ mensaje: "..." })
            Map<String, Object> cuerpo = null;
            try {
                cuerpo = e.getResponseBodyAs(MAPA);
            } catch (RuntimeException ignorado) {
                // cuerpo no JSON
            }
            Object mensaje = cuerpo == null ? null : cuerpo.get("mensaje");
            HttpStatus status = HttpStatus.resolve(e.getStatusCode().value());
            throw new ApiException(status == null ? HttpStatus.BAD_GATEWAY : status,
                    mensaje != null ? mensaje.toString() : "Error al consultar " + servicio);
        } catch (ResourceAccessException e) {
            log.warn("No se pudo contactar {}{}: {}", servicio, ruta, e.getMessage());
            throw ApiException.noDisponible("El servicio " + servicio + " no respondió");
        }
    }
}
