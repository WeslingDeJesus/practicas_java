package com.sic.horasextra.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.EstadoPeriodo;
import com.sic.horasextra.model.PeriodoNomina;

public interface PeriodoNominaRepository extends JpaRepository<PeriodoNomina, Long> {

    List<PeriodoNomina> findAllByOrderByFechaInicioDesc();

    /** Períodos que se solapan con [inicio, fin]. */
    List<PeriodoNomina> findByFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(LocalDate fin, LocalDate inicio);

    boolean existsByEstadoAndFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(EstadoPeriodo estado,
            LocalDate fecha, LocalDate mismaFecha);
}
