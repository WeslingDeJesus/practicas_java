package com.sige.asistente.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.anthropic.errors.AnthropicException;
import com.anthropic.errors.UnauthorizedException;
import com.sige.asistente.ia.AsistenteBasico;
import com.sige.asistente.ia.AsistenteClaude;
import com.sige.asistente.ia.Respuesta;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.UsuarioActual;

/**
 * Orquesta cada pregunta: guarda la conversación (procedimientos almacenados), responde con Claude si hay API key
 * y, si no la hay o la API falla, con el modo básico.
 */
@Service
public class ConversacionService {

    private static final Logger log = LoggerFactory.getLogger(ConversacionService.class);

    private final Procedimientos sp;
    private final AsistenteClaude claude;
    private final AsistenteBasico basico;
    private final int historial;

    public ConversacionService(Procedimientos sp, AsistenteClaude claude, AsistenteBasico basico,
            @Value("${sige.ia.historial:12}") int historial) {
        this.sp = sp;
        this.claude = claude;
        this.basico = basico;
        this.historial = historial;
    }

    public Map<String, Object> preguntar(Long conversacionId, String pregunta) {
        UsuarioActual u = Contexto.actual();
        String texto = pregunta.trim();
        Map<String, Object> conversacion = conversacionId == null
                ? sp.obtener("No se pudo crear la conversación", "sp_conversacion_crear", u.id(), u.usuario(), u.rol().name(), titulo(texto))
                : conversacion(conversacionId, u);
        Long id = Valores.numero(conversacion, "id");

        List<Map<String, Object>> anteriores = sp.lista("sp_mensaje_listar", id, historial);
        Map<String, Object> mensajeUsuario = sp.obtener("No se guardó el mensaje", "sp_mensaje_agregar", id, "USUARIO", texto, null, null, null, null);

        Respuesta r = responder(u, anteriores, texto);
        Map<String, Object> mensaje = sp.obtener("No se guardó la respuesta", "sp_mensaje_agregar", id, "ASISTENTE", r.texto(),
                String.join(",", r.herramientas()), r.modo(), (int) r.tokensEntrada(), (int) r.tokensSalida());

        Map<String, Object> resultado = new LinkedHashMap<>();
        resultado.put("conversacion", conversacion);
        resultado.put("pregunta", mensajeUsuario);
        resultado.put("respuesta", mensaje);
        return resultado;
    }

    private Respuesta responder(UsuarioActual u, List<Map<String, Object>> anteriores, String pregunta) {
        if (!claude.disponible()) {
            return basico.responder(u, pregunta);
        }
        try {
            return claude.responder(u, anteriores, pregunta);
        } catch (UnauthorizedException e) {
            log.error("La API key de Anthropic no es válida: usando el modo básico");
        } catch (AnthropicException e) {
            log.warn("La API de Claude no respondió ({}): usando el modo básico", e.getMessage());
        }
        Respuesta b = basico.responder(u, pregunta);
        return new Respuesta(b.texto() + "\n\n_El asistente inteligente no está disponible en este momento; esta respuesta se generó en modo básico._",
                b.herramientas(), b.modo(), 0, 0);
    }

    public List<Map<String, Object>> conversaciones() {
        return sp.lista("sp_conversacion_listar", Contexto.actual().id());
    }

    public Map<String, Object> detalle(Long id) {
        Map<String, Object> r = new LinkedHashMap<>(conversacion(id, Contexto.actual()));
        r.put("mensajes", sp.lista("sp_mensaje_listar", id, 500));
        return r;
    }

    public void eliminar(Long id) {
        sp.ejecutar("sp_conversacion_eliminar", id, Contexto.actual().id());
    }

    public void valorar(Long mensajeId, boolean util) {
        sp.ejecutar("sp_mensaje_valorar", mensajeId, Contexto.actual().id(), util ? 1 : 0);
    }

    public Map<String, Object> estadisticas() {
        return sp.uno("sp_asistente_estadisticas").orElse(Map.of());
    }

    private Map<String, Object> conversacion(Long id, UsuarioActual u) {
        return sp.obtener("La conversación no existe", "sp_conversacion_obtener", id, u.id());
    }

    private static String titulo(String pregunta) {
        String t = pregunta.replaceAll("\\s+", " ");
        return t.length() <= 60 ? t : t.substring(0, 57) + "…";
    }
}
