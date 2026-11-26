package com.sige.comun.seguridad;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * sige.seguridad.* — el secreto JWT debe ser el mismo en todos los microservicios
 * (lo emite servicio-auth y lo valida cada servicio).
 */
@ConfigurationProperties(prefix = "sige.seguridad")
public record SeguridadProperties(String jwtSecreto, int horasToken, List<String> rutasPublicas) {

    public SeguridadProperties {
        if (jwtSecreto == null || jwtSecreto.length() < 32) {
            throw new IllegalStateException("sige.seguridad.jwt-secreto debe tener al menos 32 caracteres");
        }
        horasToken = horasToken <= 0 ? 10 : horasToken;
        rutasPublicas = rutasPublicas == null ? List.of() : List.copyOf(rutasPublicas);
    }
}
