package com.clinica.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.clinica.model.Paciente;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {

    boolean existsByCedulaIgnoreCase(String cedula);

    boolean existsByCedulaIgnoreCaseAndIdNot(String cedula, Long id);

    List<Paciente> findAllByOrderByIdDesc();

    long countByFechaRegistroGreaterThanEqual(LocalDate desde);

    @Query("""
            SELECT p FROM Paciente p
            WHERE LOWER(CONCAT(p.nombre, ' ', p.apellido)) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(p.cedula) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(p.telefono) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(p.seguroMedico) LIKE LOWER(CONCAT('%', :q, '%'))
            ORDER BY p.id DESC
            """)
    List<Paciente> buscar(@Param("q") String q);
}
