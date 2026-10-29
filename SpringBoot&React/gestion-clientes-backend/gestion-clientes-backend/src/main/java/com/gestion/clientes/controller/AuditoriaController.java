package com.gestion.clientes.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.gestion.clientes.model.AccionAuditoria;
import com.gestion.clientes.model.Auditoria;
import com.gestion.clientes.service.AuditoriaService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auditoria")
@RequiredArgsConstructor
public class AuditoriaController {

    private final AuditoriaService service;

    /** Últimos 200 movimientos, opcionalmente filtrados por acción. */
    @GetMapping
    public List<Auditoria> listar(@RequestParam(required = false) AccionAuditoria accion) {
        return service.listar(accion);
    }
}
