package com.sic.horasextra.dto;

import java.math.BigDecimal;
import java.util.List;

import com.sic.horasextra.model.HoraExtra;

/** Indicadores del panel de inicio, limitados a lo que el usuario puede ver. */
public record ResumenPanel(
        String alcance,
        double horasMes,
        BigDecimal montoMes,
        long registrosMes,
        long empleadosConHoras,
        long pendientesPorAprobar,
        long misPendientes,
        List<Serie> porMes,
        List<Serie> porDepartamento,
        List<Serie> topEmpleados,
        List<Serie> porEstado,
        List<Serie> distribucion,
        Consumo miConsumo,
        List<HoraExtra> recientes) {

    /** total = horas (o cantidad en porEstado); presupuesto solo en departamentos. */
    public record Serie(String clave, String etiqueta, double total, BigDecimal monto, BigDecimal presupuesto) {
    }

    /** Horas acumuladas del usuario conectado frente a los límites configurados. */
    public record Consumo(double horasDia, double maxDia, double horasSemana, double maxSemana,
            double horasMes, double maxMes, BigDecimal montoMes) {
    }
}
