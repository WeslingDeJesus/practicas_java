package com.sic.horasextra.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.TipoDia;

public record FilaReporte(Long id, LocalDate fecha, String codigoEmpleado, String empleado, String departamento,
        LocalTime horaInicio, LocalTime horaFin, TipoDia tipoDia, double horasDiurnas, double horasNocturnas,
        double horasTotales, BigDecimal tarifaHora, BigDecimal monto, EstadoHoraExtra estado, String motivo) {
}
