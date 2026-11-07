package com.sic.horasextra.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.HoraExtra;

public interface HoraExtraRepository extends JpaRepository<HoraExtra, Long> {

    @Query("""
            select h from HoraExtra h
            where h.fecha between :desde and :hasta
              and (:empleadoId is null or h.empleado.id = :empleadoId)
              and (:departamentoId is null or h.empleado.departamento.id = :departamentoId)
              and (:estado is null or h.estado = :estado)
            order by h.fecha desc, h.horaInicio desc, h.id desc
            """)
    List<HoraExtra> buscar(@Param("desde") LocalDate desde, @Param("hasta") LocalDate hasta,
            @Param("empleadoId") Long empleadoId, @Param("departamentoId") Long departamentoId,
            @Param("estado") EstadoHoraExtra estado);

    List<HoraExtra> findByEmpleadoIdAndFechaBetween(Long empleadoId, LocalDate desde, LocalDate hasta);

    List<HoraExtra> findByEstadoInOrderByFechaAscHoraInicioAsc(Collection<EstadoHoraExtra> estados);

    List<HoraExtra> findByEstadoAndFechaBetween(EstadoHoraExtra estado, LocalDate desde, LocalDate hasta);

    List<HoraExtra> findByEstadoInAndFechaBetween(Collection<EstadoHoraExtra> estados, LocalDate desde, LocalDate hasta);

    List<HoraExtra> findByPeriodoId(Long periodoId);

    boolean existsByEmpleadoId(Long empleadoId);
}
