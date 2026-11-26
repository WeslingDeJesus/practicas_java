package com.sige.comun.seguridad;

import java.util.Arrays;

/**
 * Usuario que hace la petición, leído del JWT.
 * {@code referenciaId} es el id del estudiante o docente en el servicio académico (null para administradores).
 */
public record UsuarioActual(Long id, String usuario, String nombre, Rol rol, Long referenciaId,
        boolean debeCambiarPassword) {

    public boolean es(Rol... roles) {
        return Arrays.asList(roles).contains(rol);
    }

    public boolean esAdmin() {
        return rol == Rol.ADMIN;
    }
}
