package com.sic.horasextra.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Registro o corrección de horas extra. Sin empleadoId se usa el empleado del usuario. */
public record HoraExtraRequest(
        Long empleadoId,
        @NotNull(message = "La fecha es obligatoria") LocalDate fecha,
        @NotNull(message = "La hora de inicio es obligatoria") LocalTime horaInicio,
        @NotNull(message = "La hora de fin es obligatoria") LocalTime horaFin,
        @NotBlank(message = "Indica el motivo o la tarea realizada")
        @Size(max = 300, message = "Máximo 300 caracteres") String motivo) {
}
