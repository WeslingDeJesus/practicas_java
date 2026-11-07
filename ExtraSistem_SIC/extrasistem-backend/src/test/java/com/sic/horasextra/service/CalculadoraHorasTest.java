package com.sic.horasextra.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.Feriado;
import com.sic.horasextra.model.TipoDia;
import com.sic.horasextra.repository.FeriadoRepository;

class CalculadoraHorasTest {

    /** 2026-11-04 es miércoles; 2026-11-08 es domingo. */
    private static final LocalDate MIERCOLES = LocalDate.of(2026, 11, 4);
    private static final LocalDate DOMINGO = LocalDate.of(2026, 11, 8);
    /** Salario que da una tarifa redonda: 23.83 × 8 × 100 = 19 064 → 100.00 por hora. */
    private static final BigDecimal SALARIO = new BigDecimal("19064");

    private FeriadoRepository feriados;
    private CalculadoraHoras calculadora;
    private Configuracion c;

    @BeforeEach
    void preparar() {
        feriados = mock(FeriadoRepository.class);
        when(feriados.findByFechaBetweenOrderByFechaAsc(any(), any())).thenReturn(List.of());
        calculadora = new CalculadoraHoras(feriados);
        c = ConfiguracionService.porDefecto();
    }

    @Test
    void tarifaPorHora() {
        assertEquals(new BigDecimal("100.00"), CalculadoraHoras.tarifaHora(c, SALARIO));
    }

    @Test
    void horasDiurnasEnDiaLaborable() {
        var r = calculadora.calcular(c, SALARIO, MIERCOLES, LocalTime.of(17, 0), LocalTime.of(20, 30));
        assertEquals(TipoDia.NORMAL, r.tipoDia());
        assertEquals(3.5, r.horasDiurnas());
        assertEquals(0, r.horasNocturnas());
        // 3.5 h × 100 × 1.35
        assertEquals(new BigDecimal("472.50"), r.monto());
    }

    @Test
    void separaHorasNocturnasYCruzaMedianoche() {
        var r = calculadora.calcular(c, SALARIO, MIERCOLES, LocalTime.of(20, 0), LocalTime.of(1, 0));
        assertEquals(1, r.horasDiurnas());
        assertEquals(4, r.horasNocturnas());
        assertEquals(5, r.horasTotales());
        // 1 × 135 + 4 × 150
        assertEquals(new BigDecimal("735.00"), r.monto());
    }

    @Test
    void diaDeDescansoAlCienPorCiento() {
        var r = calculadora.calcular(c, SALARIO, DOMINGO, LocalTime.of(8, 0), LocalTime.of(12, 0));
        assertEquals(TipoDia.DESCANSO, r.tipoDia());
        assertEquals(new BigDecimal("800.00"), r.monto());
    }

    @Test
    void feriadoTienePrioridad() {
        when(feriados.findByFechaBetweenOrderByFechaAsc(any(), any()))
                .thenReturn(List.of(Feriado.builder().fecha(MIERCOLES).descripcion("Prueba").build()));
        var r = calculadora.calcular(c, SALARIO, MIERCOLES, LocalTime.of(9, 0), LocalTime.of(11, 0));
        assertEquals(TipoDia.FERIADO, r.tipoDia());
        assertEquals(new BigDecimal("400.00"), r.monto());
    }

    @Test
    void rangoNocturnoQueCruzaMedianoche() {
        LocalTime ini = LocalTime.of(21, 0);
        LocalTime fin = LocalTime.of(7, 0);
        assertTrue(CalculadoraHoras.esNocturno(LocalTime.of(23, 0), ini, fin));
        assertTrue(CalculadoraHoras.esNocturno(LocalTime.of(6, 59), ini, fin));
        assertFalse(CalculadoraHoras.esNocturno(LocalTime.of(7, 0), ini, fin));
        assertFalse(CalculadoraHoras.esNocturno(LocalTime.of(20, 59), ini, fin));
    }
}
