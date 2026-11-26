package com.sige.asistente.controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sige.asistente.ia.AsistenteClaude;
import com.sige.asistente.service.ConversacionService;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/asistente")
public class AsistenteController {

    public record Pregunta(Long conversacionId,
            @NotBlank(message = "Escribe tu pregunta") @Size(max = 2000, message = "Máximo 2000 caracteres") String mensaje) {
    }

    public record Valoracion(@NotNull Boolean util) {
    }

    private final ConversacionService conversaciones;
    private final AsistenteClaude claude;
    private final String institucion;

    public AsistenteController(ConversacionService conversaciones, AsistenteClaude claude,
            @Value("${sige.institucion.nombre}") String institucion) {
        this.conversaciones = conversaciones;
        this.claude = claude;
        this.institucion = institucion;
    }

    /** Si la IA está activa, con qué modelo, y preguntas sugeridas para el rol del usuario. */
    @GetMapping("/estado")
    public Map<String, Object> estado() {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("iaDisponible", claude.disponible());
        r.put("modelo", claude.disponible() ? claude.modelo() : null);
        r.put("institucion", institucion);
        r.put("sugerencias", switch (Contexto.actual().rol()) {
            case ESTUDIANTE -> List.of("¿Cuál es mi índice académico y cómo voy en la carrera?",
                    "¿Qué materias puedo inscribir el próximo período?", "¿Cuándo son los exámenes finales?",
                    "¿Cómo solicito una certificación de récord de notas?", "¿Dónde queda el Laboratorio de Computación 1?",
                    "¿Cuánto cuesta el crédito y cómo se paga?");
            case DOCENTE -> List.of("¿Qué secciones tengo este período?", "¿Hasta cuándo puedo publicar las calificaciones finales?",
                    "¿Cómo se compone la calificación de una materia?", "¿Qué anuncios hay para docentes?");
            case ADMIN -> List.of("Dame un resumen del período actual", "¿Qué trámites de Registro existen y cuánto cuestan?",
                    "¿Qué fechas importantes hay en el calendario?", "¿Qué recintos tenemos y dónde están?");
        });
        return r;
    }

    /** Envía una pregunta. Sin conversacionId se inicia una conversación nueva. */
    @PostMapping("/preguntar")
    public Map<String, Object> preguntar(@Valid @RequestBody Pregunta pregunta) {
        return conversaciones.preguntar(pregunta.conversacionId(), pregunta.mensaje());
    }

    @GetMapping("/conversaciones")
    public List<Map<String, Object>> listar() {
        return conversaciones.conversaciones();
    }

    @GetMapping("/conversaciones/{id}")
    public Map<String, Object> detalle(@PathVariable Long id) {
        return conversaciones.detalle(id);
    }

    @DeleteMapping("/conversaciones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        conversaciones.eliminar(id);
    }

    @PostMapping("/mensajes/{id}/valorar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void valorar(@PathVariable Long id, @Valid @RequestBody Valoracion v) {
        conversaciones.valorar(id, v.util());
    }

    @GetMapping("/estadisticas")
    @Requiere(Rol.ADMIN)
    public Map<String, Object> estadisticas() {
        return conversaciones.estadisticas();
    }
}
