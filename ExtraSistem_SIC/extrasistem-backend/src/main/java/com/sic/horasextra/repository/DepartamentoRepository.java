package com.sic.horasextra.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Departamento;

public interface DepartamentoRepository extends JpaRepository<Departamento, Long> {

    List<Departamento> findAllByOrderByNombreAsc();

    List<Departamento> findBySupervisorId(Long empleadoId);

    boolean existsBySupervisorId(Long empleadoId);

    boolean existsByCodigoIgnoreCase(String codigo);

    boolean existsByCodigoIgnoreCaseAndIdNot(String codigo, Long id);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, Long id);
}
