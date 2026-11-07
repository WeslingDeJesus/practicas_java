package com.sic.horasextra.dto;

import com.sic.horasextra.model.Usuario;

/** passwordTemporal solo viene cuando el sistema la generó: se muestra una única vez. */
public record UsuarioCreado(Usuario usuario, String passwordTemporal) {
}
