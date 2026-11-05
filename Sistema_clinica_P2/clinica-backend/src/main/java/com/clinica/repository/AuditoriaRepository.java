package com.clinica.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinica.model.Auditoria;
import com.clinica.model.Modulo;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    List<Auditoria> findTop200ByOrderByFechaDescIdDesc();

    List<Auditoria> findTop200ByModuloOrderByFechaDescIdDesc(Modulo modulo);
}
