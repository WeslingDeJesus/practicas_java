package com.sic.horasextra.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Auditoria;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.repository.AuditoriaRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final AuditoriaRepository repository;

    @Transactional(readOnly = true)
    public List<Auditoria> listar(Modulo modulo) {
        return modulo == null
                ? repository.findTop300ByOrderByFechaDescIdDesc()
                : repository.findTop300ByModuloOrderByFechaDescIdDesc(modulo);
    }

    /** Registra el cambio a nombre del usuario conectado ("sistema" fuera de una petición). */
    @Transactional
    public void registrar(AccionAuditoria accion, Modulo modulo, Long registroId, String descripcion, String detalle) {
        registrarComo(Contexto.opcional().map(UsuarioActual::usuario).orElse("sistema"),
                accion, modulo, registroId, descripcion, detalle);
    }

    @Transactional
    public void registrarComo(String usuario, AccionAuditoria accion, Modulo modulo, Long registroId,
            String descripcion, String detalle) {
        repository.save(Auditoria.builder()
                .accion(accion)
                .modulo(modulo)
                .registroId(registroId)
                .descripcion(recortar(descripcion, 200))
                .detalle(recortar(detalle, 2000))
                .usuario(usuario)
                .build());
    }

    private static String recortar(String texto, int max) {
        return texto == null || texto.length() <= max ? texto : texto.substring(0, max - 1) + "…";
    }
}
