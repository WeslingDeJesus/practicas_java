package com.clinica.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.model.AccionAuditoria;
import com.clinica.model.Auditoria;
import com.clinica.model.Modulo;
import com.clinica.repository.AuditoriaRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final AuditoriaRepository repository;

    @Transactional(readOnly = true)
    public List<Auditoria> listar(Modulo modulo) {
        return modulo == null
                ? repository.findTop200ByOrderByFechaDescIdDesc()
                : repository.findTop200ByModuloOrderByFechaDescIdDesc(modulo);
    }

    @Transactional
    public void registrar(AccionAuditoria accion, Modulo modulo, Long registroId, String descripcion, String detalle) {
        repository.save(Auditoria.builder()
                .accion(accion)
                .modulo(modulo)
                .registroId(registroId)
                .descripcion(descripcion)
                .detalle(detalle)
                .build());
    }
}
