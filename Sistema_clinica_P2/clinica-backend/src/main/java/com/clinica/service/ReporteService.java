package com.clinica.service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.dto.ResumenReporte;
import com.clinica.dto.ResumenReporte.Serie;
import com.clinica.model.Cita;
import com.clinica.model.Consulta;
import com.clinica.model.EstadoCita;
import com.clinica.model.Paciente;
import com.clinica.repository.CitaRepository;
import com.clinica.repository.ConsultaRepository;
import com.clinica.repository.MedicoRepository;
import com.clinica.repository.PacienteRepository;
import com.clinica.repository.RecetaRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReporteService {

    private static final int MESES = 6;
    private static final int TOP = 5;

    private final PacienteRepository pacienteRepository;
    private final MedicoRepository medicoRepository;
    private final CitaRepository citaRepository;
    private final ConsultaRepository consultaRepository;
    private final RecetaRepository recetaRepository;

    @Transactional(readOnly = true)
    public ResumenReporte resumen() {
        LocalDate hoy = LocalDate.now();
        YearMonth mesActual = YearMonth.from(hoy);
        LocalDate inicioMes = mesActual.atDay(1);
        LocalDate inicioPeriodo = mesActual.minusMonths(MESES - 1L).atDay(1);

        List<Cita> agendaHoy = citaRepository.findByFechaHoraBetweenOrderByFechaHoraAsc(
                hoy.atStartOfDay(), hoy.plusDays(1).atStartOfDay()).stream()
                .filter(c -> c.getFechaHora().toLocalDate().equals(hoy))
                .toList();

        List<Consulta> consultas = consultaRepository.findByFechaGreaterThanEqual(inicioPeriodo.atStartOfDay());
        Map<YearMonth, Long> porMes = consultas.stream()
                .collect(Collectors.groupingBy(c -> YearMonth.from(c.getFecha()), Collectors.counting()));
        List<Serie> consultasPorMes = IntStream.range(0, MESES)
                .mapToObj(i -> mesActual.minusMonths(MESES - 1L - i))
                .map(mes -> new Serie(mes.toString(), porMes.getOrDefault(mes, 0L)))
                .toList();

        List<Cita> citasMes = citaRepository.findByFechaHoraBetweenOrderByFechaHoraAsc(
                inicioMes.atStartOfDay(), mesActual.plusMonths(1).atDay(1).atStartOfDay());
        Map<EstadoCita, Long> porEstado = citasMes.stream()
                .collect(Collectors.groupingBy(Cita::getEstado, Collectors.counting()));
        List<Serie> citasPorEstado = Arrays.stream(EstadoCita.values())
                .map(e -> new Serie(e.name(), porEstado.getOrDefault(e, 0L)))
                .toList();

        return new ResumenReporte(
                pacienteRepository.count(),
                pacienteRepository.countByFechaRegistroGreaterThanEqual(inicioMes),
                medicoRepository.countByActivoTrue(),
                agendaHoy.stream().filter(c -> c.getEstado().ocupaHorario()).count(),
                porMes.getOrDefault(mesActual, 0L),
                recetaRepository.countByFechaGreaterThanEqual(inicioMes.atStartOfDay()),
                consultasPorMes,
                citasPorEstado,
                top(consultas, c -> c.getMedico().getEspecialidad()),
                top(consultas, Consulta::getDiagnostico),
                agendaHoy);
    }

    private static List<Serie> top(List<Consulta> consultas, Function<Consulta, String> clave) {
        return consultas.stream()
                .map(clave)
                .filter(v -> v != null && !v.isBlank())
                .collect(Collectors.groupingBy(String::trim, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(TOP)
                .map(e -> new Serie(e.getKey(), e.getValue()))
                .toList();
    }

    /** CSV en UTF-8 con BOM para que Excel muestre bien los acentos. */
    @Transactional(readOnly = true)
    public byte[] pacientesCsv() {
        StringBuilder csv = new StringBuilder("﻿");
        csv.append("ID,Cédula,Nombre,Apellido,Nacimiento,Edad,Sexo,Teléfono,Email,Tipo de sangre,Seguro,Nº afiliado,Alergias,Registro\n");
        for (Paciente p : pacienteRepository.findAllByOrderByIdDesc()) {
            csv.append(String.join(",",
                    String.valueOf(p.getId()),
                    celda(p.getCedula()),
                    celda(p.getNombre()),
                    celda(p.getApellido()),
                    celda(p.getFechaNacimiento()),
                    celda(p.getEdad()),
                    celda(p.getSexo()),
                    celda(p.getTelefono()),
                    celda(p.getEmail()),
                    celda(p.getTipoSangre()),
                    celda(p.getSeguroMedico()),
                    celda(p.getNumeroAfiliado()),
                    celda(p.getAlergias()),
                    celda(p.getFechaRegistro()))).append('\n');
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String celda(Object valor) {
        if (valor == null) {
            return "";
        }
        String texto = valor.toString();
        if (texto.contains(",") || texto.contains("\"") || texto.contains("\n")) {
            return "\"" + texto.replace("\"", "\"\"") + "\"";
        }
        return texto;
    }
}
