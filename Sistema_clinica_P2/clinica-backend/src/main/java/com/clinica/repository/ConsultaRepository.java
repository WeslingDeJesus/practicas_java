package com.clinica.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.clinica.model.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, Long> {

    List<Consulta> findByPacienteIdOrderByFechaDesc(Long pacienteId);

    List<Consulta> findTop200ByOrderByFechaDesc();

    List<Consulta> findByFechaGreaterThanEqual(LocalDateTime desde);

    Optional<Consulta> findByCitaId(Long citaId);

    boolean existsByCitaId(Long citaId);

    boolean existsByPacienteId(Long pacienteId);

    boolean existsByMedicoId(Long medicoId);

    @Query("""
            SELECT c FROM Consulta c
            WHERE LOWER(CONCAT(c.paciente.nombre, ' ', c.paciente.apellido)) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.paciente.cedula) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.diagnostico) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(c.motivo) LIKE LOWER(CONCAT('%', :q, '%'))
            ORDER BY c.fecha DESC
            """)
    List<Consulta> buscar(@Param("q") String q);
}
