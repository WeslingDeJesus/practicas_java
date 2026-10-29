package com.gestion.clientes.service;

import java.nio.charset.StandardCharsets;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestion.clientes.dto.ResumenReporte;
import com.gestion.clientes.dto.ResumenReporte.Serie;
import com.gestion.clientes.model.AccionAuditoria;
import com.gestion.clientes.model.Cliente;
import com.gestion.clientes.repository.AuditoriaRepository;
import com.gestion.clientes.repository.ClienteRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReporteService {

    private static final int MESES = 6;
    private static final int TOP_EMPRESAS = 5;

    private final ClienteRepository clienteRepository;
    private final AuditoriaRepository auditoriaRepository;

    @Transactional(readOnly = true)
    public ResumenReporte resumen() {
        List<Cliente> clientes = clienteRepository.findAll();
        YearMonth mesActual = YearMonth.now();

        Map<YearMonth, Long> porMes = clientes.stream()
                .map(Cliente::getFechaRegistro)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(YearMonth::from, Collectors.counting()));

        List<Serie> registrosPorMes = IntStream.range(0, MESES)
                .mapToObj(i -> mesActual.minusMonths(MESES - 1 - i))
                .map(mes -> new Serie(mes.toString(), porMes.getOrDefault(mes, 0L)))
                .toList();

        Map<String, Long> empresas = clientes.stream()
                .map(Cliente::getEmpresa)
                .filter(e -> e != null && !e.isBlank())
                .collect(Collectors.groupingBy(String::trim, Collectors.counting()));

        List<Serie> topEmpresas = empresas.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(TOP_EMPRESAS)
                .map(e -> new Serie(e.getKey(), e.getValue()))
                .toList();

        Map<String, Long> actividad = new LinkedHashMap<>();
        for (AccionAuditoria accion : AccionAuditoria.values()) {
            actividad.put(accion.name(), auditoriaRepository.countByAccion(accion));
        }

        return new ResumenReporte(
                clientes.size(),
                porMes.getOrDefault(mesActual, 0L),
                empresas.values().stream().mapToLong(Long::longValue).sum(),
                empresas.size(),
                registrosPorMes,
                topEmpresas,
                actividad);
    }

    /** CSV en UTF-8 con BOM para que Excel muestre bien los acentos. */
    @Transactional(readOnly = true)
    public byte[] clientesCsv() {
        StringBuilder csv = new StringBuilder("﻿");
        csv.append("ID,Nombre,Apellido,Email,Teléfono,Empresa,Fecha de registro\n");
        for (Cliente c : clienteRepository.findAllByOrderByIdDesc()) {
            csv.append(c.getId()).append(',')
                    .append(celda(c.getNombre())).append(',')
                    .append(celda(c.getApellido())).append(',')
                    .append(celda(c.getEmail())).append(',')
                    .append(celda(c.getTelefono())).append(',')
                    .append(celda(c.getEmpresa())).append(',')
                    .append(c.getFechaRegistro() == null ? "" : c.getFechaRegistro())
                    .append('\n');
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String celda(String valor) {
        if (valor == null) {
            return "";
        }
        if (valor.contains(",") || valor.contains("\"") || valor.contains("\n")) {
            return "\"" + valor.replace("\"", "\"\"") + "\"";
        }
        return valor;
    }
}
