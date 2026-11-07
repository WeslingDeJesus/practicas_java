package com.sic.horasextra.dto;

import java.util.List;

import com.sic.horasextra.model.PeriodoNomina;

/** Vista previa de un período: lo que se pagará y lo que falta por aprobar. */
public record PeriodoResumen(PeriodoNomina periodo, GrupoReporte totales, int pendientes,
        List<GrupoReporte> porEmpleado) {
}
