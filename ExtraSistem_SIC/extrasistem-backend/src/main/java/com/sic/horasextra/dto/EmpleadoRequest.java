package com.sic.horasextra.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EmpleadoRequest(
        @NotBlank(message = "El código es obligatorio") @Size(max = 20, message = "Máximo 20 caracteres") String codigo,
        @NotBlank(message = "La cédula es obligatoria") @Size(max = 20, message = "Máximo 20 caracteres") String cedula,
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 60, message = "Máximo 60 caracteres") String nombre,
        @NotBlank(message = "El apellido es obligatorio") @Size(max = 60, message = "Máximo 60 caracteres") String apellido,
        @NotBlank(message = "El cargo es obligatorio") @Size(max = 80, message = "Máximo 80 caracteres") String cargo,
        @NotNull(message = "El departamento es obligatorio") Long departamentoId,
        @NotNull(message = "El salario es obligatorio") @DecimalMin(value = "1", message = "Debe ser mayor que cero") BigDecimal salarioMensual,
        @Email(message = "El email no es válido") @Size(max = 120, message = "Máximo 120 caracteres") String email,
        @Size(max = 20, message = "Máximo 20 caracteres") String telefono,
        LocalDate fechaIngreso,
        boolean activo) {
}
