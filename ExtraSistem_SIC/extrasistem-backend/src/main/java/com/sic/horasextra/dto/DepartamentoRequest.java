package com.sic.horasextra.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DepartamentoRequest(
        @NotBlank(message = "El código es obligatorio") @Size(max = 10, message = "Máximo 10 caracteres") String codigo,
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 80, message = "Máximo 80 caracteres") String nombre,
        @Size(max = 20, message = "Máximo 20 caracteres") String centroCosto,
        @DecimalMin(value = "0", message = "No puede ser negativo") BigDecimal presupuestoMensual,
        Long supervisorId,
        boolean activo) {
}
