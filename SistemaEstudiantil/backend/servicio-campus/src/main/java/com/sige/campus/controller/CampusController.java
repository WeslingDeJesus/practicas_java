package com.sige.campus.controller;

import java.util.LinkedHashMap;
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

import com.sige.campus.CampusApplication.AulaSolicitud;
import com.sige.campus.CampusApplication.EdificioSolicitud;
import com.sige.campus.CampusApplication.RecintoSolicitud;
import com.sige.campus.service.GeocodificacionService;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

import jakarta.validation.Valid;

/**
 * Recintos, edificios y aulas (lectura: cualquier usuario; escritura: administradores),
 * búsqueda del recinto más cercano y geocodificación de direcciones.
 */
@RestController
@RequestMapping("/api/campus")
public class CampusController {

    private final Procedimientos sp;
    private final GeocodificacionService geo;

    public CampusController(Procedimientos sp, GeocodificacionService geo) {
        this.sp = sp;
        this.geo = geo;
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        return sp.uno("sp_campus_resumen").orElse(Map.of());
    }

    // ------------------------------------------------------------ recintos
    @GetMapping("/recintos")
    public List<Map<String, Object>> recintos(@RequestParam(required = false) String buscar,
            @RequestParam(defaultValue = "false") boolean activos) {
        return sp.lista("sp_recinto_listar", buscar, activos ? 1 : 0);
    }

    /** Recintos ordenados por distancia a la ubicación indicada (la del navegador del estudiante). */
    @GetMapping("/recintos/cercanos")
    public List<Map<String, Object>> cercanos(@RequestParam double lat, @RequestParam double lng,
            @RequestParam(defaultValue = "5") int limite) {
        return sp.lista("sp_recinto_cercanos", lat, lng, Math.max(1, Math.min(limite, 20)));
    }

    /** Recinto con sus edificios y aulas. */
    @GetMapping("/recintos/{id}")
    public Map<String, Object> recinto(@PathVariable Long id) {
        Map<String, Object> r = new LinkedHashMap<>(sp.obtener("El recinto no existe", "sp_recinto_obtener", id));
        r.put("listaEdificios", sp.lista("sp_edificio_listar", id));
        r.put("listaAulas", sp.lista("sp_aula_buscar", null, id, null, null, null, 0));
        return r;
    }

    @PostMapping("/recintos")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearRecinto(@Valid @RequestBody RecintoSolicitud r) {
        return sp.obtener("No se pudo crear el recinto", "sp_recinto_crear", r.codigo().trim(), r.nombre().trim(),
                r.direccion().trim(), r.ciudad().trim(), r.provincia(), r.telefono(), r.email(), r.horario(),
                r.descripcion(), r.latitud(), r.longitud(), r.esPrincipal(), r.activo());
    }

    @PutMapping("/recintos/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarRecinto(@PathVariable Long id, @Valid @RequestBody RecintoSolicitud r) {
        return sp.obtener("El recinto no existe", "sp_recinto_actualizar", id, r.codigo().trim(), r.nombre().trim(),
                r.direccion().trim(), r.ciudad().trim(), r.provincia(), r.telefono(), r.email(), r.horario(),
                r.descripcion(), r.latitud(), r.longitud(), r.esPrincipal(), r.activo());
    }

    @DeleteMapping("/recintos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarRecinto(@PathVariable Long id) {
        sp.ejecutar("sp_recinto_eliminar", id);
    }

    // ------------------------------------------------------------ edificios
    @GetMapping("/edificios")
    public List<Map<String, Object>> edificios(@RequestParam(required = false) Long recintoId) {
        return sp.lista("sp_edificio_listar", recintoId);
    }

    @GetMapping("/edificios/{id}")
    public Map<String, Object> edificio(@PathVariable Long id) {
        return sp.obtener("El edificio no existe", "sp_edificio_obtener", id);
    }

    @PostMapping("/edificios")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearEdificio(@Valid @RequestBody EdificioSolicitud e) {
        return sp.obtener("No se pudo crear el edificio", "sp_edificio_crear", e.recintoId(), e.codigo().trim(),
                e.nombre().trim(), e.descripcion(), e.pisos(), e.latitud(), e.longitud(), e.activo());
    }

    @PutMapping("/edificios/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarEdificio(@PathVariable Long id, @Valid @RequestBody EdificioSolicitud e) {
        return sp.obtener("El edificio no existe", "sp_edificio_actualizar", id, e.recintoId(), e.codigo().trim(),
                e.nombre().trim(), e.descripcion(), e.pisos(), e.latitud(), e.longitud(), e.activo());
    }

    @DeleteMapping("/edificios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarEdificio(@PathVariable Long id) {
        sp.ejecutar("sp_edificio_eliminar", id);
    }

    // ------------------------------------------------------------ aulas
    @GetMapping("/aulas")
    public List<Map<String, Object>> aulas(@RequestParam(required = false) String buscar,
            @RequestParam(required = false) Long recintoId, @RequestParam(required = false) Long edificioId,
            @RequestParam(required = false) String tipo, @RequestParam(required = false) Integer capacidadMin,
            @RequestParam(defaultValue = "false") boolean activas) {
        return sp.lista("sp_aula_buscar", buscar, recintoId, edificioId, tipo, capacidadMin, activas ? 1 : 0);
    }

    @GetMapping("/aulas/{id}")
    public Map<String, Object> aula(@PathVariable Long id) {
        return sp.obtener("El aula no existe", "sp_aula_obtener", id);
    }

    @PostMapping("/aulas")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearAula(@Valid @RequestBody AulaSolicitud a) {
        return sp.obtener("No se pudo crear el aula", "sp_aula_crear", a.edificioId(), a.codigo().trim(), a.nombre().trim(),
                a.tipo(), a.capacidad(), a.piso(), a.recursos(), a.accesible(), a.activa());
    }

    @PutMapping("/aulas/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarAula(@PathVariable Long id, @Valid @RequestBody AulaSolicitud a) {
        return sp.obtener("El aula no existe", "sp_aula_actualizar", id, a.edificioId(), a.codigo().trim(),
                a.nombre().trim(), a.tipo(), a.capacidad(), a.piso(), a.recursos(), a.accesible(), a.activa());
    }

    @DeleteMapping("/aulas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarAula(@PathVariable Long id) {
        sp.ejecutar("sp_aula_eliminar", id);
    }

    // ------------------------------------------------------------ geocodificación (OpenStreetMap)
    @GetMapping("/geocodificar")
    public List<Map<String, Object>> geocodificar(@RequestParam String q) {
        return geo.buscar(q);
    }

    @GetMapping("/geocodificar/inversa")
    public Map<String, Object> inversa(@RequestParam double lat, @RequestParam double lng) {
        return geo.inversa(lat, lng);
    }
}
