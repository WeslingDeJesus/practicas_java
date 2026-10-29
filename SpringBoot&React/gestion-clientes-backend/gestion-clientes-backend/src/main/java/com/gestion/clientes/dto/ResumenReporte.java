package com.gestion.clientes.dto;

import java.util.List;
import java.util.Map;

public record ResumenReporte(
        long totalClientes,
        long nuevosEsteMes,
        long clientesConEmpresa,
        long totalEmpresas,
        List<Serie> registrosPorMes,
        List<Serie> topEmpresas,
        Map<String, Long> actividad) {

    public record Serie(String etiqueta, long total) {
    }
}
