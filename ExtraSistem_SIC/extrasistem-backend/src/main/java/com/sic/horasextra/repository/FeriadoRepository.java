package com.sic.horasextra.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Feriado;

public interface FeriadoRepository extends JpaRepository<Feriado, Long> {

    List<Feriado> findAllByOrderByFechaAsc();

    List<Feriado> findByFechaBetweenOrderByFechaAsc(LocalDate desde, LocalDate hasta);

    boolean existsByFecha(LocalDate fecha);
}
