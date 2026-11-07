package com.sic.horasextra.seguridad;

import com.sic.horasextra.model.Rol;

/** Usuario que hace la petición (lo coloca el interceptor de autenticación). */
public record UsuarioActual(Long id, String usuario, String nombre, Rol rol, Long empleadoId,
        boolean debeCambiarPassword) {

    public boolean es(Rol minimo) {
        return rol.alMenos(minimo);
    }
}
