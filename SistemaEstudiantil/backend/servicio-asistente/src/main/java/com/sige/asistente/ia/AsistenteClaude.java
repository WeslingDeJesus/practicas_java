package com.sige.asistente.ia;

import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.models.messages.CacheControlEphemeral;
import com.anthropic.models.messages.ContentBlock;
import com.anthropic.models.messages.ContentBlockParam;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;
import com.anthropic.models.messages.TextBlockParam;
import com.anthropic.models.messages.Tool;
import com.anthropic.models.messages.ToolResultBlockParam;
import com.anthropic.models.messages.ToolUseBlock;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

import tools.jackson.databind.json.JsonMapper;

/**
 * Asistente con Claude (API de Anthropic, SDK oficial para Java) y "tool use":
 * Claude decide qué herramientas llamar (notas, horario, trámites, calendario, recintos...), el servicio las
 * ejecuta contra los microservicios con el token del usuario y le devuelve los resultados, hasta que Claude
 * redacta la respuesta final.
 */
@Component
public class AsistenteClaude {

    private static final Logger log = LoggerFactory.getLogger(AsistenteClaude.class);
    private static final int MAX_RESULTADO = 15_000;
    private static final DateTimeFormatter FECHA_LARGA = DateTimeFormatter.ofPattern("EEEE d 'de' MMMM 'de' yyyy", Locale.of("es", "DO"));

    private final AnthropicClient cliente;
    private final Herramientas herramientas;
    private final JsonMapper json;
    private final String modelo;
    private final String esfuerzo;
    private final long maxTokens;
    private final int maxRondas;
    private final boolean fallbacks;
    private final boolean cachePrompt;
    private final String institucion;
    private final String siglas;
    private final Map<Rol, String> sistema = new EnumMap<>(Rol.class);
    private final Map<Rol, List<Tool>> definiciones = new EnumMap<>(Rol.class);

    public AsistenteClaude(Herramientas herramientas, JsonMapper json,
            @Value("${sige.ia.api-key:}") String apiKey,
            @Value("${sige.ia.base-url:}") String baseUrl,
            @Value("${sige.ia.modelo}") String modelo,
            @Value("${sige.ia.esfuerzo:medium}") String esfuerzo,
            @Value("${sige.ia.max-tokens:8000}") long maxTokens,
            @Value("${sige.ia.max-rondas:8}") int maxRondas,
            @Value("${sige.ia.fallbacks:true}") boolean fallbacks,
            @Value("${sige.ia.timeout-segundos:120}") long timeoutSegundos,
            @Value("${sige.ia.cache-prompt:true}") boolean cachePrompt,
            @Value("${sige.institucion.nombre}") String institucion,
            @Value("${sige.institucion.siglas}") String siglas) {
        this.herramientas = herramientas;
        this.json = json;
        this.modelo = modelo;
        this.esfuerzo = esfuerzo;
        this.maxTokens = maxTokens;
        this.maxRondas = maxRondas;
        this.fallbacks = fallbacks;
        this.cachePrompt = cachePrompt;
        this.institucion = institucion;
        this.siglas = siglas;
        if (apiKey == null || apiKey.isBlank()) {
            this.cliente = null;
        } else {
            AnthropicOkHttpClient.Builder constructor = AnthropicOkHttpClient.builder().apiKey(apiKey)
                    .timeout(Duration.ofSeconds(timeoutSegundos)).maxRetries(2);
            if (baseUrl != null && !baseUrl.isBlank()) {
                constructor.baseUrl(baseUrl); // proxy o gateway corporativo hacia la API
            }
            this.cliente = constructor.build();
        }
        log.info(cliente == null
                ? "Asistente IA en modo básico: define ANTHROPIC_API_KEY para usar Claude"
                : "Asistente IA con Claude ({}), esfuerzo {}", modelo, esfuerzo);
    }

    public boolean disponible() {
        return cliente != null;
    }

    public String modelo() {
        return modelo;
    }

    /**
     * Responde la pregunta teniendo en cuenta el historial (mensajes USUARIO/ASISTENTE en orden).
     * Lanza com.anthropic.errors.AnthropicException si la API falla (el servicio pasa entonces al modo básico).
     */
    public Respuesta responder(UsuarioActual usuario, List<Map<String, Object>> historial, String pregunta) {
        // Indicaciones estables por rol, con caché de prompt (herramientas + sistema se reutilizan entre usuarios)
        TextBlockParam.Builder indicaciones = TextBlockParam.builder()
                .text(sistema.computeIfAbsent(usuario.rol(), this::indicaciones));
        if (cachePrompt) {
            indicaciones.cacheControl(CacheControlEphemeral.builder().build());
        }
        MessageCreateParams.Builder solicitud = MessageCreateParams.builder()
                .model(modelo)
                .maxTokens(maxTokens)
                .systemOfTextBlockParams(List.of(indicaciones.build()))
                .outputConfig(OutputConfig.builder().effort(OutputConfig.Effort.of(esfuerzo)).build());
        definiciones.computeIfAbsent(usuario.rol(), this::definicionesPara).forEach(solicitud::addTool);
        if (fallbacks) {
            // Si el modelo rechaza la solicitud, el API la reintenta con un modelo alternativo
            solicitud.putAdditionalHeader("anthropic-beta", "server-side-fallback-2026-07-01");
            solicitud.putAdditionalBodyProperty("fallbacks", JsonValue.from("default"));
        }

        agregarHistorial(solicitud, historial);
        solicitud.addUserMessageOfContentBlockParams(List.of(
                ContentBlockParam.ofText(TextBlockParam.builder().text(contexto(usuario)).build()),
                ContentBlockParam.ofText(TextBlockParam.builder().text(pregunta).build())));

        Set<String> usadas = new LinkedHashSet<>();
        long entrada = 0;
        long salida = 0;
        for (int ronda = 0; ronda < maxRondas; ronda++) {
            Message mensaje = cliente.messages().create(solicitud.build());
            entrada += mensaje.usage().inputTokens();
            salida += mensaje.usage().outputTokens();
            StopReason motivo = mensaje.stopReason().orElse(StopReason.END_TURN);

            if (StopReason.TOOL_USE.equals(motivo)) {
                // Se devuelve el turno completo del asistente (incluye sus bloques de razonamiento) y todos los resultados juntos
                solicitud.addMessage(mensaje);
                List<ContentBlockParam> resultados = new ArrayList<>();
                for (ContentBlock bloque : mensaje.content()) {
                    bloque.toolUse().ifPresent(uso -> {
                        usadas.add(uso.name());
                        resultados.add(ContentBlockParam.ofToolResult(ejecutar(usuario.rol(), uso)));
                    });
                }
                solicitud.addUserMessageOfContentBlockParams(resultados);
                continue;
            }
            if (StopReason.PAUSE_TURN.equals(motivo)) {
                solicitud.addMessage(mensaje);
                continue;
            }
            if (StopReason.REFUSAL.equals(motivo)) {
                return new Respuesta("Lo siento, no puedo ayudarte con esa solicitud. Puedo responder preguntas sobre "
                        + "trámites, inscripción, calificaciones, horarios, calendario, anuncios y recintos de la universidad.",
                        List.copyOf(usadas), "IA", entrada, salida);
            }
            String texto = texto(mensaje);
            if (StopReason.MAX_TOKENS.equals(motivo)) {
                texto += "\n\n_(Respuesta recortada por longitud. Pregunta por una parte más específica si necesitas más detalle.)_";
            }
            return new Respuesta(texto.isBlank() ? "No encontré una respuesta. ¿Puedes reformular la pregunta?" : texto,
                    List.copyOf(usadas), "IA", entrada, salida);
        }
        return new Respuesta("La consulta requirió demasiados pasos. Intenta dividirla en preguntas más concretas.",
                List.copyOf(usadas), "IA", entrada, salida);
    }

    private ToolResultBlockParam ejecutar(Rol rol, ToolUseBlock uso) {
        ToolResultBlockParam.Builder resultado = ToolResultBlockParam.builder().toolUseId(uso.id());
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> argumentos = uso._input().convert(Map.class);
            String datos = json.writeValueAsString(herramientas.ejecutar(rol, uso.name(), argumentos));
            if (datos.length() > MAX_RESULTADO) {
                datos = datos.substring(0, MAX_RESULTADO) + " …[resultado recortado]";
            }
            return resultado.content(datos).build();
        } catch (ApiException e) {
            return resultado.content("{\"error\": " + json.writeValueAsString(e.getMessage()) + "}").isError(true).build();
        } catch (RuntimeException e) {
            log.warn("Falló la herramienta {}: {}", uso.name(), e.getMessage());
            return resultado.content("{\"error\": \"No se pudo obtener la información en este momento\"}").isError(true).build();
        }
    }

    /** Historial en texto (sin bloques de razonamiento de turnos anteriores), alternando usuario/asistente. */
    private static void agregarHistorial(MessageCreateParams.Builder solicitud, List<Map<String, Object>> historial) {
        String esperado = "USUARIO";
        for (Map<String, Object> m : historial) {
            String rol = String.valueOf(m.get("rol"));
            String contenido = String.valueOf(m.get("contenido"));
            if (!rol.equals(esperado) || contenido.isBlank()) {
                continue;
            }
            if ("USUARIO".equals(rol)) {
                solicitud.addUserMessage(contenido);
                esperado = "ASISTENTE";
            } else {
                solicitud.addAssistantMessage(contenido);
                esperado = "USUARIO";
            }
        }
        if ("ASISTENTE".equals(esperado)) {
            // La última pregunta guardada quedó sin respuesta: se cierra el turno para mantener la alternancia
            solicitud.addAssistantMessage("(Sin respuesta)");
        }
    }

    private static String texto(Message mensaje) {
        StringBuilder sb = new StringBuilder();
        for (ContentBlock bloque : mensaje.content()) {
            bloque.text().ifPresent(t -> sb.append(sb.isEmpty() ? "" : "\n\n").append(t.text()));
        }
        return sb.toString().trim();
    }

    private static String contexto(UsuarioActual u) {
        return "Contexto de la conversación: hoy es " + LocalDate.now().format(FECHA_LARGA) + ". Usuario conectado: "
                + u.nombre() + " (" + u.rol().getEtiqueta().toLowerCase() + ", usuario " + u.usuario() + ").";
    }

    private List<Tool> definicionesPara(Rol rol) {
        return herramientas.para(rol).stream().map(h -> {
            Tool.InputSchema.Properties.Builder props = Tool.InputSchema.Properties.builder();
            h.propiedades().forEach((nombre, esquema) -> props.putAdditionalProperty(nombre, JsonValue.from(esquema)));
            return Tool.builder()
                    .name(h.nombre())
                    .description(h.descripcion())
                    .inputSchema(Tool.InputSchema.builder().properties(props.build()).required(h.requeridas()).build())
                    .build();
        }).toList();
    }

    private String indicaciones(Rol rol) {
        String quien = switch (rol) {
            case ESTUDIANTE -> "Atiendes a un estudiante. Con las herramientas puedes consultar su situación académica, "
                    + "calificaciones, horario y oferta de inscripción, además de toda la información institucional.";
            case DOCENTE -> "Atiendes a un docente. Con las herramientas puedes consultar sus secciones y su resumen del "
                    + "período, además de toda la información institucional.";
            case ADMIN -> "Atiendes a personal administrativo. Con las herramientas puedes consultar los indicadores "
                    + "institucionales y toda la información general.";
        };
        return """
                Eres el Asistente Virtual de la %s (%s), integrado en el portal estudiantil SIGE. %s

                Respondes preguntas institucionales: trámites y procesos, inscripción y retiro de materias, calificaciones \
                e índice académico, horarios, calendario académico, anuncios, pagos y becas, graduación, reglamento, \
                recintos, edificios y aulas, servicios y contactos.

                Cómo trabajar:
                - Los datos personales (notas, índice, horario, materias disponibles, secciones) salen siempre de las \
                herramientas. No inventes ni supongas datos.
                - Antes de explicar un proceso, regla, costo, requisito, fecha o contacto, consúltalo con \
                buscar_informacion_institucional, listar_tramites o consultar_calendario. Si las herramientas no tienen \
                la información, dilo con claridad y recomienda acudir a la Oficina de Registro.
                - Puedes llamar varias herramientas a la vez cuando necesites varios datos.
                - Solo informas: no puedes inscribir ni retirar materias, cambiar calificaciones ni registrar pagos. \
                Indica en qué menú del portal se hace (Inicio, Inscripción, Mi horario, Calificaciones, Mis secciones, \
                Recintos, Calendario, Anuncios, Trámites y preguntas).
                - Interpreta "hoy", "esta semana" o "el próximo período" con la fecha indicada en el contexto.
                - Si la pregunta no tiene relación con la universidad, responde en una frase que solo puedes ayudar con \
                temas institucionales.
                - Solo hablas de los datos del usuario conectado; nunca de otras personas.

                Formato:
                - Español claro y cordial; tutea al usuario. Ve directo a la respuesta y sé breve.
                - Usa viñetas para pasos o requisitos y **negritas** para datos clave (fechas, montos, notas, aulas). \
                Evita tablas y encabezados grandes.
                - Escala de calificaciones: A 90-100, B 80-89, C 70-79, D 60-69, F menos de 60; se aprueba con 70. \
                El índice académico es sobre 4.0.
                """.formatted(institucion, siglas, quien);
    }
}
