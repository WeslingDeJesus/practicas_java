package com.clinica.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.clinica.model.Medico;

public interface MedicoRepository extends JpaRepository<Medico, Long> {

    boolean existsByExequaturIgnoreCase(String exequatur);

    boolean existsByExequaturIgnoreCaseAndIdNot(String exequatur, Long id);

    List<Medico> findAllByOrderByApellidoAscNombreAsc();

    long countByActivoTrue();

    @Query("""
            SELECT m FROM Medico m
            WHERE LOWER(CONCAT(m.nombre, ' ', m.apellido)) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.especialidad) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(m.exequatur) LIKE LOWER(CONCAT('%', :q, '%'))
            ORDER BY m.apellido, m.nombre
            """)
    List<Medico> buscar(@Param("q") String q);
}
