package com.sige.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Cuerpos de las peticiones del servicio de autenticación. */
public final class Solicitudes {

    private Solicitudes() {
    }

    public record Login(
            @NotBlank(message = "Escribe tu usuario") String usuario,
            @NotBlank(message = "Escribe tu contraseña") String password) {
    }

    public record CambioPassword(
            @NotBlank(message = "Escribe tu contraseña actual") String actual,
            @NotBlank(message = "Escribe la nueva contraseña")
            @Size(min = 8, max = 72, message = "Debe tener entre 8 y 72 caracteres")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Debe combinar letras y números")
            String nueva) {
    }

    public record Usuario(
            @NotBlank(message = "El usuario es obligatorio")
            @Size(min = 3, max = 40, message = "Entre 3 y 40 caracteres")
            @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "Solo letras, números, punto, guion y guion bajo")
            String usuario,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
            @Email(message = "Correo no válido") @Size(max = 120) String email,
            @NotNull(message = "Elige el rol") String rol,
            Long referenciaId,
            Boolean activo,
            /** Opcional: si no se indica se genera una contraseña temporal. */
            @Size(max = 72) String password) {
    }
}
