package com.sic.horasextra.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ReporteHoras(String empresa, String rnc, String moneda, LocalDate desde, LocalDate hasta,
        String agrupacion, String filtros, LocalDateTime generado, String generadoPor,
        List<GrupoReporte> grupos, GrupoReporte totales, List<FilaReporte> detalle) {
}
