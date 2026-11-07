package com.sic.horasextra.dto;

import com.sic.horasextra.model.Rol;

/** Datos del usuario conectado que necesita la interfaz. */
public record PerfilUsuario(Long id, String usuario, String nombre, String email, Rol rol, String rolEtiqueta,
        int nivel, Long empleadoId, String empleadoNombre, String departamento, String cargo,
        boolean supervisaDepartamentos, boolean debeCambiarPassword) {
}
