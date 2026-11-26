package com.sige.academico.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sige.academico.service.RendimientoService;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

@RestController
@RequestMapping("/api/academico/resumen")
@Requiere(Rol.ADMIN)
public class ResumenController {

    private final RendimientoService rendimiento;

    public ResumenController(RendimientoService rendimiento) {
        this.rendimiento = rendimiento;
    }

    /** Indicadores del panel de administración: totales, período actual, por carrera, por período y literales. */
    @GetMapping
    public Map<String, Object> resumen() {
        return rendimiento.resumenAdmin();
    }
}
