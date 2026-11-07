package com.sic.horasextra.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PeriodoRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 80, message = "Máximo 80 caracteres") String nombre,
        @NotNull(message = "La fecha de inicio es obligatoria") LocalDate fechaInicio,
        @NotNull(message = "La fecha de fin es obligatoria") LocalDate fechaFin,
        @Size(max = 300, message = "Máximo 300 caracteres") String observaciones) {
}
