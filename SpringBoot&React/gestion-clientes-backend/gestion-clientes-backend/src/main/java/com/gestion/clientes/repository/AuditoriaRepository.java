package com.gestion.clientes.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.gestion.clientes.model.AccionAuditoria;
import com.gestion.clientes.model.Auditoria;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    List<Auditoria> findTop200ByOrderByFechaDescIdDesc();

    List<Auditoria> findTop200ByAccionOrderByFechaDescIdDesc(AccionAuditoria accion);

    long countByAccion(AccionAuditoria accion);
}
