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
import com.sige.academico.service.CatalogoService;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

import jakarta.validation.Valid;

/** Carreras (con su pensum), materias (con prerrequisitos) y períodos académicos. Lectura: cualquier usuario. */
@RestController
@RequestMapping("/api/academico")
public class CatalogoController {

    private final CatalogoService catalogo;

    public CatalogoController(CatalogoService catalogo) {
        this.catalogo = catalogo;
    }

    // ------------------------------------------------------------ carreras
    @GetMapping("/carreras")
    public List<Map<String, Object>> carreras(@RequestParam(required = false) String buscar) {
        return catalogo.carreras(buscar);
    }

    @GetMapping("/carreras/{id}")
    public Map<String, Object> carrera(@PathVariable Long id) {
        return catalogo.carrera(id);
    }

    @PostMapping("/carreras")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearCarrera(@Valid @RequestBody Solicitudes.Carrera datos) {
        return catalogo.crearCarrera(datos);
    }

    @PutMapping("/carreras/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarCarrera(@PathVariable Long id, @Valid @RequestBody Solicitudes.Carrera datos) {
        return catalogo.actualizarCarrera(id, datos);
    }

    @DeleteMapping("/carreras/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarCarrera(@PathVariable Long id) {
        catalogo.eliminarCarrera(id);
    }

    @GetMapping("/carreras/{id}/pensum")
    public List<Map<String, Object>> pensum(@PathVariable Long id) {
        return catalogo.pensum(id);
    }

    @PostMapping("/carreras/{id}/pensum")
    @Requiere(Rol.ADMIN)
    public List<Map<String, Object>> agregarAlPensum(@PathVariable Long id, @Valid @RequestBody Solicitudes.PensumItem item) {
        return catalogo.agregarAlPensum(id, item);
    }

    @DeleteMapping("/carreras/{id}/pensum/{materiaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void quitarDelPensum(@PathVariable Long id, @PathVariable Long materiaId) {
        catalogo.quitarDelPensum(id, materiaId);
    }

    // ------------------------------------------------------------ materias
    @GetMapping("/materias")
    public List<Map<String, Object>> materias(@RequestParam(required = false) String buscar,
            @RequestParam(required = false) Long carreraId) {
        return catalogo.materias(buscar, carreraId);
    }

    @GetMapping("/materias/{id}")
    public Map<String, Object> materia(@PathVariable Long id) {
        return catalogo.materia(id);
    }

    @PostMapping("/materias")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearMateria(@Valid @RequestBody Solicitudes.Materia datos) {
        return catalogo.crearMateria(datos);
    }

    @PutMapping("/materias/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarMateria(@PathVariable Long id, @Valid @RequestBody Solicitudes.Materia datos) {
        return catalogo.actualizarMateria(id, datos);
    }

    @DeleteMapping("/materias/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarMateria(@PathVariable Long id) {
        catalogo.eliminarMateria(id);
    }

    @PostMapping("/materias/{id}/prerrequisitos")
    @Requiere(Rol.ADMIN)
    public List<Map<String, Object>> agregarPrerrequisito(@PathVariable Long id, @Valid @RequestBody Solicitudes.Prerrequisito p) {
        return catalogo.agregarPrerrequisito(id, p.prerrequisitoId());
    }

    @DeleteMapping("/materias/{id}/prerrequisitos/{prerrequisitoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void quitarPrerrequisito(@PathVariable Long id, @PathVariable Long prerrequisitoId) {
        catalogo.quitarPrerrequisito(id, prerrequisitoId);
    }

    // ------------------------------------------------------------ períodos
    @GetMapping("/periodos")
    public List<Map<String, Object>> periodos() {
        return catalogo.periodos();
    }

    @GetMapping("/periodos/actual")
    public Map<String, Object> periodoActual() {
        return catalogo.periodoActual();
    }

    /** Período con la inscripción abierta, o {} si no hay ninguno. */
    @GetMapping("/periodos/inscripcion")
    public Map<String, Object> periodoInscripcion() {
        return catalogo.periodoInscripcion().orElse(Map.of());
    }

    @GetMapping("/periodos/{id}")
    public Map<String, Object> periodo(@PathVariable Long id) {
        return catalogo.periodo(id);
    }

    @PostMapping("/periodos")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearPeriodo(@Valid @RequestBody Solicitudes.Periodo datos) {
        return catalogo.crearPeriodo(datos);
    }

    @PutMapping("/periodos/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarPeriodo(@PathVariable Long id, @Valid @RequestBody Solicitudes.Periodo datos) {
        return catalogo.actualizarPeriodo(id, datos);
    }

    @DeleteMapping("/periodos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarPeriodo(@PathVariable Long id) {
        catalogo.eliminarPeriodo(id);
    }

    @PostMapping("/periodos/{id}/actual")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> marcarActual(@PathVariable Long id) {
        return catalogo.marcarActual(id);
    }
}
