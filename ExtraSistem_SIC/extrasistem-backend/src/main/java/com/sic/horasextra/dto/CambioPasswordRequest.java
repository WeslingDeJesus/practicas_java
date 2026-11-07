package com.sic.horasextra.dto;

import jakarta.validation.constraints.NotBlank;

public record CambioPasswordRequest(
        @NotBlank(message = "Escribe tu contraseña actual") String actual,
        @NotBlank(message = "Escribe la nueva contraseña") String nueva) {
}
