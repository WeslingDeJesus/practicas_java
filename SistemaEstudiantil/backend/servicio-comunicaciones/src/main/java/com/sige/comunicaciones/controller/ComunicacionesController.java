package com.sige.comunicaciones.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.format.annotation.DateTimeFormat;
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

import com.sige.comun.cliente.ClienteServicios;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;
import com.sige.comunicaciones.ComunicacionesApplication.AnuncioSolicitud;
import com.sige.comunicaciones.ComunicacionesApplication.EventoSolicitud;
import com.sige.comunicaciones.ComunicacionesApplication.PreguntaSolicitud;
import com.sige.comunicaciones.ComunicacionesApplication.TramiteSolicitud;

import jakarta.validation.Valid;

/** Anuncios, calendario académico, trámites, preguntas frecuentes y búsqueda en la base de conocimiento. */
@RestController
@RequestMapping("/api/comunicaciones")
public class ComunicacionesController {

    private final Procedimientos sp;
    private final ClienteServicios clientes;

    public ComunicacionesController(Procedimientos sp, ClienteServicios clientes) {
        this.sp = sp;
        this.clientes = clientes;
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        return sp.uno("sp_comunicaciones_resumen").orElse(Map.of());
    }

    // ------------------------------------------------------------ anuncios
    /** Anuncios vigentes para el usuario (según su rol). Con todos=true el administrador ve también los vencidos. */
    @GetMapping("/anuncios")
    public List<Map<String, Object>> anuncios(@RequestParam(defaultValue = "false") boolean todos,
            @RequestParam(required = false) String buscar, @RequestParam(required = false) String categoria,
            @RequestParam(required = false) Long recintoId, @RequestParam(defaultValue = "50") int limite) {
        UsuarioActual u = Contexto.actual();
        if (todos && u.esAdmin()) {
            return sp.lista("sp_anuncio_listar", buscar, categoria);
        }
        return sp.lista("sp_anuncio_vigentes", audiencia(u), recintoId, Math.max(1, Math.min(limite, 200)));
    }

    @GetMapping("/anuncios/{id}")
    public Map<String, Object> anuncio(@PathVariable Long id) {
        return sp.obtener("El anuncio no existe", "sp_anuncio_obtener", id);
    }

    @PostMapping("/anuncios")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearAnuncio(@Valid @RequestBody AnuncioSolicitud a) {
        return sp.obtener("No se pudo publicar el anuncio", "sp_anuncio_crear", a.titulo().trim(), a.contenido().trim(),
                a.categoria(), a.audiencia(), a.recintoId(), nombreRecinto(a.recintoId()), a.fijado(), a.publicadoDesde(),
                a.publicadoHasta(), Contexto.actual().nombre());
    }

    @PutMapping("/anuncios/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarAnuncio(@PathVariable Long id, @Valid @RequestBody AnuncioSolicitud a) {
        return sp.obtener("El anuncio no existe", "sp_anuncio_actualizar", id, a.titulo().trim(), a.contenido().trim(),
                a.categoria(), a.audiencia(), a.recintoId(), nombreRecinto(a.recintoId()), a.fijado(), a.publicadoDesde(),
                a.publicadoHasta());
    }

    @DeleteMapping("/anuncios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarAnuncio(@PathVariable Long id) {
        sp.ejecutar("sp_anuncio_eliminar", id);
    }

    // ------------------------------------------------------------ calendario
    @GetMapping("/eventos")
    public List<Map<String, Object>> eventos(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) String tipo) {
        return sp.lista("sp_evento_listar", desde, hasta, tipo);
    }

    @GetMapping("/eventos/proximos")
    public List<Map<String, Object>> proximos(@RequestParam(defaultValue = "60") int dias, @RequestParam(defaultValue = "20") int limite) {
        return sp.lista("sp_evento_proximos", Math.max(1, Math.min(dias, 730)), Math.max(1, Math.min(limite, 100)));
    }

    @GetMapping("/eventos/{id}")
    public Map<String, Object> evento(@PathVariable Long id) {
        return sp.obtener("El evento no existe", "sp_evento_obtener", id);
    }

    @PostMapping("/eventos")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearEvento(@Valid @RequestBody EventoSolicitud e) {
        return sp.obtener("No se pudo crear el evento", "sp_evento_crear", e.titulo().trim(), e.descripcion(), e.tipo(),
                e.fechaInicio(), e.fechaFin(), e.periodoCodigo(), e.recintoId(), nombreRecinto(e.recintoId()));
    }

    @PutMapping("/eventos/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarEvento(@PathVariable Long id, @Valid @RequestBody EventoSolicitud e) {
        return sp.obtener("El evento no existe", "sp_evento_actualizar", id, e.titulo().trim(), e.descripcion(), e.tipo(),
                e.fechaInicio(), e.fechaFin(), e.periodoCodigo(), e.recintoId(), nombreRecinto(e.recintoId()));
    }

    @DeleteMapping("/eventos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarEvento(@PathVariable Long id) {
        sp.ejecutar("sp_evento_eliminar", id);
    }

    // ------------------------------------------------------------ trámites
    @GetMapping("/tramites")
    public List<Map<String, Object>> tramites(@RequestParam(required = false) String buscar,
            @RequestParam(required = false) String categoria) {
        return sp.lista("sp_tramite_listar", buscar, categoria, Contexto.actual().esAdmin() ? 0 : 1);
    }

    @GetMapping("/tramites/{id}")
    public Map<String, Object> tramite(@PathVariable Long id) {
        return sp.obtener("El trámite no existe", "sp_tramite_obtener", id);
    }

    @PostMapping("/tramites")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearTramite(@Valid @RequestBody TramiteSolicitud t) {
        return sp.obtener("No se pudo crear el trámite", "sp_tramite_crear", t.codigo().trim(), t.nombre().trim(), t.categoria(),
                t.descripcion(), t.requisitos(), t.pasos(), t.costo(), t.duracion(), t.departamento(), t.modalidad(), t.activo());
    }

    @PutMapping("/tramites/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarTramite(@PathVariable Long id, @Valid @RequestBody TramiteSolicitud t) {
        return sp.obtener("El trámite no existe", "sp_tramite_actualizar", id, t.codigo().trim(), t.nombre().trim(),
                t.categoria(), t.descripcion(), t.requisitos(), t.pasos(), t.costo(), t.duracion(), t.departamento(),
                t.modalidad(), t.activo());
    }

    @DeleteMapping("/tramites/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarTramite(@PathVariable Long id) {
        sp.ejecutar("sp_tramite_eliminar", id);
    }

    // ------------------------------------------------------------ preguntas frecuentes
    @GetMapping("/faq")
    public List<Map<String, Object>> preguntas(@RequestParam(required = false) String buscar,
            @RequestParam(required = false) String categoria) {
        return sp.lista("sp_faq_listar", buscar, categoria, Contexto.actual().esAdmin() ? 0 : 1);
    }

    @PostMapping("/faq")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.ADMIN)
    public Map<String, Object> crearPregunta(@Valid @RequestBody PreguntaSolicitud p) {
        return sp.obtener("No se pudo crear la pregunta", "sp_faq_crear", p.categoria().trim(), p.pregunta().trim(),
                p.respuesta().trim(), p.orden(), p.activa());
    }

    @PutMapping("/faq/{id}")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> actualizarPregunta(@PathVariable Long id, @Valid @RequestBody PreguntaSolicitud p) {
        return sp.obtener("La pregunta no existe", "sp_faq_actualizar", id, p.categoria().trim(), p.pregunta().trim(),
                p.respuesta().trim(), p.orden(), p.activa());
    }

    @DeleteMapping("/faq/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.ADMIN)
    public void eliminarPregunta(@PathVariable Long id) {
        sp.ejecutar("sp_faq_eliminar", id);
    }

    // ------------------------------------------------------------ base de conocimiento
    /** Búsqueda por relevancia en preguntas frecuentes, trámites, anuncios vigentes y calendario. */
    @GetMapping("/conocimiento")
    public List<Map<String, Object>> conocimiento(@RequestParam String q, @RequestParam(defaultValue = "6") int limite) {
        if (q.isBlank()) {
            throw ApiException.invalido("Escribe qué quieres buscar");
        }
        return sp.lista("sp_conocimiento_buscar", q.trim(), audiencia(Contexto.actual()), Math.max(1, Math.min(limite, 20)));
    }

    private static String audiencia(UsuarioActual u) {
        return switch (u.rol()) {
            case ESTUDIANTE -> "ESTUDIANTES";
            case DOCENTE -> "DOCENTES";
            case ADMIN -> null;
        };
    }

    private String nombreRecinto(Long recintoId) {
        if (recintoId == null) {
            return null;
        }
        return Valores.texto(clientes.getMapa("servicio-campus", "/api/campus/recintos/" + recintoId), "nombre");
    }
}
