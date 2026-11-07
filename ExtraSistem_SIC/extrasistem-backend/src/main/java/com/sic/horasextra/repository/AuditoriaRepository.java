package com.sic.horasextra.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Auditoria;
import com.sic.horasextra.model.Modulo;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    List<Auditoria> findTop300ByOrderByFechaDescIdDesc();

    List<Auditoria> findTop300ByModuloOrderByFechaDescIdDesc(Modulo modulo);
}
