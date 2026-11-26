package com.sige.academico.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sige.academico.dto.Solicitudes;
import com.sige.academico.service.InscripcionService;
import com.sige.academico.service.PersonaService;
import com.sige.academico.service.RendimientoService;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

import jakarta.validation.Valid;

/** Fichas de estudiantes y docentes (administración académica). */
@RestController
@RequestMapping("/api/academico")
@Requiere(Rol.ADMIN)
public class PersonaController {

    private final PersonaService personas;
    private final RendimientoService rendimiento;
    private final InscripcionService inscripciones;

    public PersonaController(PersonaService personas, RendimientoService rendimiento, InscripcionService inscripciones) {
        this.personas = personas;
        this.rendimiento = rendimiento;
        this.inscripciones = inscripciones;
    }

    // ------------------------------------------------------------ estudiantes
    @GetMapping("/estudiantes")
    public List<Map<String, Object>> estudiantes(@RequestParam(required = false) String buscar,
            @RequestParam(required = false) Long carreraId, @RequestParam(required = false) String estado) {
        return personas.estudiantes(buscar, carreraId, estado);
    }

    @GetMapping("/estudiantes/{id}")
    public Map<String, Object> estudiante(@PathVariable Long id) {
        return personas.estudiante(id);
    }

    /** Devuelve { estudiante, cuenta: { usuario, passwordTemporal } } o { estudiante, avisoCuenta }. */
    @PostMapping("/estudiantes")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> crearEstudiante(@Valid @RequestBody Solicitudes.Estudiante datos) {
        return personas.crearEstudiante(datos);
    }

    @PutMapping("/estudiantes/{id}")
    public Map<String, Object> actualizarEstudiante(@PathVariable Long id, @Valid @RequestBody Solicitudes.Estudiante datos) {
        return personas.actualizarEstudiante(id, datos);
    }

    @DeleteMapping("/estudiantes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarEstudiante(@PathVariable Long id) {
        personas.eliminarEstudiante(id);
    }

    @GetMapping("/estudiantes/{id}/cuenta")
    public Map<String, Object> cuentaEstudiante(@PathVariable Long id) {
        return personas.cuentaEstudiante(id);
    }

    @PostMapping("/estudiantes/{id}/cuenta")
    public Map<String, Object> crearCuentaEstudiante(@PathVariable Long id) {
        return personas.crearCuentaEstudiante(personas.estudiante(id));
    }

    @GetMapping("/estudiantes/{id}/record")
    public Map<String, Object> record(@PathVariable Long id) {
        return rendimiento.record(id);
    }

    @GetMapping("/estudiantes/{id}/inscripciones")
    public List<Map<String, Object>> inscripcionesEstudiante(@PathVariable Long id, @RequestParam(required = false) Long periodoId) {
        return inscripciones.deEstudiante(id, periodoId);
    }

    @GetMapping("/estudiantes/{id}/oferta")
    public Map<String, Object> ofertaEstudiante(@PathVariable Long id, @RequestParam(required = false) Long periodoId) {
        return inscripciones.oferta(id, periodoId);
    }

    // ------------------------------------------------------------ docentes
    @GetMapping("/docentes")
    public List<Map<String, Object>> docentes(@RequestParam(required = false) String buscar,
            @RequestParam(defaultValue = "false") boolean activos) {
        return personas.docentes(buscar, activos);
    }

    @GetMapping("/docentes/{id}")
    public Map<String, Object> docente(@PathVariable Long id) {
        return personas.docente(id);
    }

    @PostMapping("/docentes")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> crearDocente(@Valid @RequestBody Solicitudes.Docente datos) {
        return personas.crearDocente(datos);
    }

    @PutMapping("/docentes/{id}")
    public Map<String, Object> actualizarDocente(@PathVariable Long id, @Valid @RequestBody Solicitudes.Docente datos) {
        return personas.actualizarDocente(id, datos);
    }

    @DeleteMapping("/docentes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarDocente(@PathVariable Long id) {
        personas.eliminarDocente(id);
    }

    @GetMapping("/docentes/{id}/cuenta")
    public Map<String, Object> cuentaDocente(@PathVariable Long id) {
        return personas.cuentaDocente(id);
    }

    @PostMapping("/docentes/{id}/cuenta")
    public Map<String, Object> crearCuentaDocente(@PathVariable Long id) {
        return personas.crearCuentaDocente(personas.docente(id));
    }
}
