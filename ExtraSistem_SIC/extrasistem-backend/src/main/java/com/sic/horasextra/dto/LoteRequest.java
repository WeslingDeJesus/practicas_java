package com.sic.horasextra.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record LoteRequest(
        @NotEmpty(message = "Selecciona al menos una solicitud") List<Long> ids,
        @Size(max = 500, message = "Máximo 500 caracteres") String comentario) {
}
