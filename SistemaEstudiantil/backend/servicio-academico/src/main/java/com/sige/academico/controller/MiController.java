package com.sige.academico.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sige.academico.service.InscripcionService;
import com.sige.academico.service.PersonaService;
import com.sige.academico.service.RendimientoService;
import com.sige.academico.service.SeccionService;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

/**
 * Autoservicio: lo que ve el usuario conectado sobre sí mismo (también lo consulta el asistente IA
 * reenviando el token del estudiante, de modo que solo accede a sus propios datos).
 */
@RestController
@RequestMapping("/api/academico/mi")
public class MiController {

    private final PersonaService personas;
    private final InscripcionService inscripciones;
    private final RendimientoService rendimiento;
    private final SeccionService secciones;

    public MiController(PersonaService personas, InscripcionService inscripciones, RendimientoService rendimiento,
            SeccionService secciones) {
        this.personas = personas;
        this.inscripciones = inscripciones;
        this.rendimiento = rendimiento;
        this.secciones = secciones;
    }

    /** Ficha del estudiante o del docente conectado. */
    @GetMapping("/perfil")
    @Requiere({ Rol.ESTUDIANTE, Rol.DOCENTE })
    public Map<String, Object> perfil() {
        UsuarioActual u = vinculado();
        return u.rol() == Rol.ESTUDIANTE ? personas.estudiante(u.referenciaId()) : personas.docente(u.referenciaId());
    }

    /** Estudiante: índice, créditos y avance. Docente: secciones y calificaciones pendientes. */
    @GetMapping("/resumen")
    @Requiere({ Rol.ESTUDIANTE, Rol.DOCENTE })
    public Map<String, Object> resumen() {
        UsuarioActual u = vinculado();
        return u.rol() == Rol.ESTUDIANTE ? rendimiento.indice(u.referenciaId()) : rendimiento.resumenDocente(u.referenciaId());
    }

    @GetMapping("/inscripciones")
    @Requiere(Rol.ESTUDIANTE)
    public List<Map<String, Object>> misInscripciones(@RequestParam(required = false) Long periodoId) {
        return inscripciones.deEstudiante(vinculado().referenciaId(), periodoId);
    }

    @GetMapping("/record")
    @Requiere(Rol.ESTUDIANTE)
    public Map<String, Object> miRecord() {
        return rendimiento.record(vinculado().referenciaId());
    }

    @GetMapping("/oferta")
    @Requiere(Rol.ESTUDIANTE)
    public Map<String, Object> miOferta(@RequestParam(required = false) Long periodoId) {
        return inscripciones.oferta(vinculado().referenciaId(), periodoId);
    }

    @GetMapping("/secciones")
    @Requiere(Rol.DOCENTE)
    public List<Map<String, Object>> misSecciones(@RequestParam(required = false) Long periodoId) {
        return secciones.listar(periodoId, null, vinculado().referenciaId(), null);
    }

    private static UsuarioActual vinculado() {
        UsuarioActual u = Contexto.actual();
        if (u.referenciaId() == null) {
            throw ApiException.conflicto("Tu cuenta no está vinculada a una ficha de estudiante o docente");
        }
        return u;
    }
}
