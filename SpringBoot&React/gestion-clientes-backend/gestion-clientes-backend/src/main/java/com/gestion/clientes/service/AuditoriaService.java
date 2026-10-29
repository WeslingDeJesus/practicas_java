package com.gestion.clientes.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gestion.clientes.model.AccionAuditoria;
import com.gestion.clientes.model.Auditoria;
import com.gestion.clientes.model.Cliente;
import com.gestion.clientes.repository.AuditoriaRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final AuditoriaRepository repository;

    @Transactional(readOnly = true)
    public List<Auditoria> listar(AccionAuditoria accion) {
        return accion == null
                ? repository.findTop200ByOrderByFechaDescIdDesc()
                : repository.findTop200ByAccionOrderByFechaDescIdDesc(accion);
    }

    @Transactional
    public void registrar(AccionAuditoria accion, Cliente cliente, String detalle) {
        repository.save(Auditoria.builder()
                .accion(accion)
                .clienteId(cliente.getId())
                .clienteNombre(cliente.getNombre() + " " + cliente.getApellido())
                .detalle(detalle)
                .build());
    }
}
