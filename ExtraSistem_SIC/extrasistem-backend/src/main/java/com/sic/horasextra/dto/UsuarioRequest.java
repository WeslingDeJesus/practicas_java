package com.sic.horasextra.dto;

import com.sic.horasextra.model.Rol;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Alta o edición de usuario. La contraseña solo se usa al crear (vacía = se genera una temporal). */
public record UsuarioRequest(
        @NotBlank(message = "El usuario es obligatorio") @Size(min = 3, max = 40, message = "Entre 3 y 40 caracteres")
        @Pattern(regexp = "[A-Za-z0-9._-]+", message = "Solo letras, números, punto, guion y guion bajo") String usuario,
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 120, message = "Máximo 120 caracteres") String nombre,
        @Email(message = "El email no es válido") @Size(max = 120, message = "Máximo 120 caracteres") String email,
        @NotNull(message = "El rol es obligatorio") Rol rol,
        Long empleadoId,
        boolean activo,
        String password) {
}
