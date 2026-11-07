package com.sic.horasextra.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Empleado;

public interface EmpleadoRepository extends JpaRepository<Empleado, Long> {

    List<Empleado> findAllByOrderByApellidoAscNombreAsc();

    boolean existsByCodigoIgnoreCase(String codigo);

    boolean existsByCodigoIgnoreCaseAndIdNot(String codigo, Long id);

    boolean existsByCedula(String cedula);

    boolean existsByCedulaAndIdNot(String cedula, Long id);

    boolean existsByDepartamentoId(Long departamentoId);

    long countByActivoTrue();
}
