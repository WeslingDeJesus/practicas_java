package com.sic.horasextra.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.Locale;

import org.springframework.stereotype.Component;

import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.TipoDia;
import com.sic.horasextra.repository.FeriadoRepository;

import lombok.RequiredArgsConstructor;

/**
 * Calcula horas y montos de una jornada de horas extra.
 * <ul>
 * <li>Tarifa por hora = salario mensual / días laborables del mes / horas de la jornada.</li>
 * <li>Día normal: horas diurnas × (1 + recargo diurno) + horas nocturnas × (1 + recargo nocturno).</li>
 * <li>Día de descanso o feriado: todas las horas con su recargo (100 % por defecto).</li>
 * </ul>
 * Si las horas pasan de medianoche, el tipo de día lo determina la fecha de inicio.
 */
@Component
@RequiredArgsConstructor
public class CalculadoraHoras {

    /** Máximo de horas continuas que se aceptan en un registro. */
    public static final double MAX_HORAS_REGISTRO = 16;
    private static final Locale ES = Locale.forLanguageTag("es-DO");

    private final FeriadoRepository feriadoRepository;

    public record Resultado(TipoDia tipoDia, String descripcionDia, double horasDiurnas, double horasNocturnas,
            double horasTotales, BigDecimal tarifaHora, BigDecimal monto) {
    }

    public Resultado calcular(Configuracion c, BigDecimal salarioMensual, LocalDate fecha, LocalTime inicio,
            LocalTime fin) {
        LocalDateTime desde = fecha.atTime(inicio);
        LocalDateTime hasta = fin.isAfter(inicio) ? fecha.atTime(fin) : fecha.plusDays(1).atTime(fin);

        long minutosDiurnos = 0;
        long minutosNocturnos = 0;
        for (LocalDateTime t = desde; t.isBefore(hasta); t = t.plusMinutes(1)) {
            if (esNocturno(t.toLocalTime(), c.getInicioNocturno(), c.getFinNocturno())) {
                minutosNocturnos++;
            } else {
                minutosDiurnos++;
            }
        }
        double diurnas = horas(minutosDiurnos);
        double nocturnas = horas(minutosNocturnos);
        double total = horas(minutosDiurnos + minutosNocturnos);

        TipoDia tipo;
        String descripcion;
        var feriado = feriadoRepository.findByFechaBetweenOrderByFechaAsc(fecha, fecha);
        if (!feriado.isEmpty()) {
            tipo = TipoDia.FERIADO;
            descripcion = "Feriado: " + feriado.get(0).getDescripcion();
        } else if (fecha.getDayOfWeek() == c.getDiaDescanso()) {
            tipo = TipoDia.DESCANSO;
            descripcion = "Día de descanso (" + fecha.getDayOfWeek().getDisplayName(TextStyle.FULL, ES) + ")";
        } else {
            tipo = TipoDia.NORMAL;
            descripcion = "Día laborable";
        }

        BigDecimal tarifa = tarifaHora(c, salarioMensual);
        BigDecimal horasPonderadas = switch (tipo) {
            case NORMAL -> bd(diurnas).multiply(factor(c.getRecargoDiurno()))
                    .add(bd(nocturnas).multiply(factor(c.getRecargoNocturno())));
            case DESCANSO -> bd(total).multiply(factor(c.getRecargoDescanso()));
            case FERIADO -> bd(total).multiply(factor(c.getRecargoFeriado()));
        };
        BigDecimal monto = tarifa.multiply(horasPonderadas).setScale(2, RoundingMode.HALF_UP);
        return new Resultado(tipo, descripcion, diurnas, nocturnas, total, tarifa, monto);
    }

    public static BigDecimal tarifaHora(Configuracion c, BigDecimal salarioMensual) {
        return salarioMensual
                .divide(bd(c.getDiasLaborablesMes()), 10, RoundingMode.HALF_UP)
                .divide(bd(c.getHorasJornadaDiaria()), 2, RoundingMode.HALF_UP);
    }

    /** Un minuto es nocturno si cae en [inicio, fin), contemplando rangos que cruzan medianoche. */
    static boolean esNocturno(LocalTime t, LocalTime inicio, LocalTime fin) {
        if (inicio.equals(fin)) {
            return false;
        }
        return inicio.isBefore(fin)
                ? !t.isBefore(inicio) && t.isBefore(fin)
                : !t.isBefore(inicio) || t.isBefore(fin);
    }

    public static double redondear(double valor) {
        return Math.round(valor * 100) / 100.0;
    }

    private static double horas(long minutos) {
        return redondear(minutos / 60.0);
    }

    private static BigDecimal factor(double recargo) {
        return BigDecimal.ONE.add(bd(recargo).divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP));
    }

    private static BigDecimal bd(double valor) {
        return BigDecimal.valueOf(valor);
    }
}
