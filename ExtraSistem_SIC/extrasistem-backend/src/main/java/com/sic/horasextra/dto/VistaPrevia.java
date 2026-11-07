package com.sic.horasextra.dto;

import java.math.BigDecimal;
import java.util.List;

import com.sic.horasextra.model.TipoDia;

/** Resultado del cálculo antes de guardar, para mostrarlo en el formulario. */
public record VistaPrevia(TipoDia tipoDia, String descripcionDia, double horasDiurnas, double horasNocturnas,
        double horasTotales, BigDecimal tarifaHora, BigDecimal monto, List<String> avisos, boolean bloqueado) {
}
