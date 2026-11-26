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
import com.sige.academico.service.RendimientoService;
import com.sige.academico.service.SeccionService;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

import jakarta.validation.Valid;

/** Secciones, inscripciones y calificaciones. */
@RestController
@RequestMapping("/api/academico")
public class SeccionController {

    private final SeccionService secciones;
    private final InscripcionService inscripciones;
    private final RendimientoService rendimiento;

    public SeccionController(SeccionService secciones, InscripcionService inscripciones, RendimientoService rendimiento) {
        this.secciones = secciones;
        this.inscripciones = inscripciones;
        this.rendimiento = rendimiento;
    }

    // ------------------------------------------------------------ secciones
    @GetMapping("/secciones")
    public List<Map<String, Object>> listar(@RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) Long materiaId, @RequestParam(required = false) Long docenteId,
            @RequestParam(required = false) String buscar) {
        return secciones.listar(periodoId, materiaId, docenteId, buscar);
    }

    @GetMapping("/secciones/{id}")
    public Map<String, Object> obtener(@PathVariable Long id) {
        return secciones.obtener(id);
    }

    @PostMapping("/secciones")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crear(@Valid @RequestBody Solicitudes.Seccion datos) {
        return secciones.crear(datos);
    }

    @PutMapping("/secciones/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizar(@PathVariable Long id, @Valid @RequestBody Solicitudes.Seccion datos) {
        return secciones.actualizar(id, datos);
    }

    @DeleteMapping("/secciones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminar(@PathVariable Long id) {
        secciones.eliminar(id);
    }

    /** Lista de clase con calificaciones (docente de la sección o administrador). */
    @GetMapping("/secciones/{id}/estudiantes")
    @Requiere({ Rol.ADMIN, Rol.DOCENTE })
    public List<Map<String, Object>> estudiantes(@PathVariable Long id) {
        return secciones.estudiantes(id);
    }

    @PostMapping("/secciones/{id}/publicar")
    @Requiere({ Rol.ADMIN, Rol.DOCENTE })
    public Map<String, Object> publicar(@PathVariable Long id) {
        return rendimiento.publicar(id);
    }

    // ------------------------------------------------------------ inscripciones
    /** Estudiante: se inscribe a sí mismo. Administrador: indica estudianteId (permite inscripción tardía). */
    @PostMapping("/inscripciones")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere({ Rol.ADMIN, Rol.ESTUDIANTE })
    public Map<String, Object> inscribir(@Valid @RequestBody Solicitudes.Inscripcion datos) {
        return inscripciones.inscribir(datos);
    }

    @PostMapping("/inscripciones/{id}/retirar")
    @Requiere({ Rol.ADMIN, Rol.ESTUDIANTE })
    public Map<String, Object> retirar(@PathVariable Long id) {
        return inscripciones.retirar(id);
    }

    // ------------------------------------------------------------ calificaciones
    @PutMapping("/calificaciones/{inscripcionId}")
    @Requiere({ Rol.ADMIN, Rol.DOCENTE })
    public Map<String, Object> calificar(@PathVariable Long inscripcionId, @Valid @RequestBody Solicitudes.Calificacion datos) {
        return rendimiento.registrarCalificacion(inscripcionId, datos);
    }
}
