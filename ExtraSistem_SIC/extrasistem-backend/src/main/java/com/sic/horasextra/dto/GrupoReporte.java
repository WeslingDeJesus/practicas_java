package com.sic.horasextra.dto;

import java.math.BigDecimal;

/** Una fila agrupada de reporte (empleado, departamento, mes, tipo...) o los totales. */
public record GrupoReporte(String clave, String etiqueta, String detalle, long registros, double horasDiurnas,
        double horasNocturnas, double horasTotales, BigDecimal monto, BigDecimal presupuesto) {
}
