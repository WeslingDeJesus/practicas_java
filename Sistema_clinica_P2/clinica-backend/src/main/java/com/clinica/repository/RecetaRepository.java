package com.clinica.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.clinica.model.Receta;

public interface RecetaRepository extends JpaRepository<Receta, Long> {

    List<Receta> findByPacienteIdOrderByFechaDesc(Long pacienteId);

    List<Receta> findTop200ByOrderByFechaDesc();

    long countByFechaGreaterThanEqual(LocalDateTime desde);

    boolean existsByPacienteId(Long pacienteId);

    boolean existsByMedicoId(Long medicoId);

    @Query("""
            SELECT DISTINCT r FROM Receta r LEFT JOIN r.medicamentos m
            WHERE LOWER(CONCAT(r.paciente.nombre, ' ', r.paciente.apellido)) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(r.paciente.cedula) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.medicamento) LIKE LOWER(CONCAT('%', :q, '%'))
            ORDER BY r.fecha DESC
            """)
    List<Receta> buscar(@Param("q") String q);
}
