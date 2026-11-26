package com.sige.asistente.ia;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;

import org.springframework.stereotype.Component;
import org.springframework.web.util.UriUtils;

import com.sige.comun.cliente.ClienteServicios;
import com.sige.comun.datos.Valores;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Rol;

/**
 * Herramientas que el asistente puede usar para responder. Cada una llama a otro microservicio
 * reenviando el JWT del usuario, así el asistente solo ve lo que ese usuario podría ver en el portal
 * (un estudiante, solo sus propias notas y horario).
 * <p>
 * Las usan los dos modos: Claude las elige mediante "tool use" y el modo básico las llama según palabras clave.
 */
@Component
public class Herramientas {

    private static final String ACADEMICO = "servicio-academico";
    private static final String CAMPUS = "servicio-campus";
    private static final String COMUNICACIONES = "servicio-comunicaciones";

    private static final Set<Rol> TODOS = EnumSet.allOf(Rol.class);
    private static final Set<Rol> ESTUDIANTES = EnumSet.of(Rol.ESTUDIANTE);
    private static final Set<Rol> DOCENTES = EnumSet.of(Rol.DOCENTE);

    /** Definición de una herramienta: nombre, descripción, esquema JSON de entrada, roles y ejecución. */
    public record Herramienta(String nombre, String descripcion, Map<String, Object> propiedades, List<String> requeridas,
            Set<Rol> roles, Function<Map<String, Object>, Object> ejecutar) {
    }

    private final ClienteServicios clientes;
    private final Map<String, Herramienta> herramientas = new LinkedHashMap<>();

    public Herramientas(ClienteServicios clientes) {
        this.clientes = clientes;
        registrar();
    }

    public List<Herramienta> para(Rol rol) {
        return herramientas.values().stream().filter(h -> h.roles().contains(rol)).toList();
    }

    /** Ejecuta la herramienta con los argumentos dados. Lanza ApiException si no existe o el rol no puede usarla. */
    public Object ejecutar(Rol rol, String nombre, Map<String, Object> argumentos) {
        Herramienta h = herramientas.get(nombre);
        if (h == null || !h.roles().contains(rol)) {
            throw ApiException.invalido("Herramienta no disponible: " + nombre);
        }
        return h.ejecutar().apply(argumentos == null ? Map.of() : argumentos);
    }

    // ------------------------------------------------------------------ catálogo
    private void registrar() {
        agregar("buscar_informacion_institucional",
                "Busca en la base de conocimiento oficial de la universidad: preguntas frecuentes y reglamento, trámites "
                        + "(requisitos, pasos, costos, duración y departamento), anuncios vigentes y calendario. Úsala para "
                        + "cualquier pregunta sobre procesos, reglas académicas, pagos, becas, graduación, servicios o contactos. "
                        + "Escribe la consulta con palabras clave en español (por ejemplo: 'retiro de materias fecha límite').",
                Map.of("consulta", texto("Palabras clave de lo que se busca")), List.of("consulta"), TODOS,
                a -> clientes.getLista(COMUNICACIONES, "/api/comunicaciones/conocimiento?limite=6&q=" + q(a.get("consulta"))));

        agregar("listar_tramites",
                "Lista los trámites institucionales con su descripción, requisitos, pasos, costo (RD$), duración, departamento "
                        + "y modalidad. Filtra opcionalmente por categoría.",
                Map.of("categoria", enumeracion("Categoría del trámite",
                        List.of("REGISTRO", "ACADEMICO", "FINANZAS", "BIENESTAR", "GRADUACION", "TECNOLOGIA"))),
                List.of(), TODOS,
                a -> clientes.getLista(COMUNICACIONES, "/api/comunicaciones/tramites" + param("?categoria=", a.get("categoria"))));

        agregar("consultar_anuncios",
                "Devuelve los anuncios institucionales vigentes para el usuario (urgentes, académicos, financieros, eventos).",
                Map.of(), List.of(), TODOS,
                a -> clientes.getLista(COMUNICACIONES, "/api/comunicaciones/anuncios?limite=15"));

        agregar("consultar_calendario",
                "Consulta el calendario académico: inscripción, inicio y fin de clases, exámenes, fechas límite de retiro, "
                        + "pagos, feriados y graduación. Sin fechas devuelve los eventos de los próximos 4 meses.",
                Map.of("desde", fecha("Fecha inicial (AAAA-MM-DD)"), "hasta", fecha("Fecha final (AAAA-MM-DD)"),
                        "tipo", enumeracion("Tipo de evento",
                                List.of("INSCRIPCION", "CLASES", "EXAMENES", "RETIRO", "FERIADO", "PAGOS", "GRADUACION", "ACTIVIDAD"))),
                List.of(), TODOS, this::calendario);

        agregar("consultar_periodos",
                "Lista los períodos académicos (cuatrimestres) con sus fechas de inicio y fin, ventana de inscripción, "
                        + "fecha límite de retiro, estado (PLANIFICADO, INSCRIPCION, EN_CURSO, CERRADO) y máximo de créditos.",
                Map.of(), List.of(), TODOS,
                a -> clientes.getLista(ACADEMICO, "/api/academico/periodos"));

        agregar("consultar_carreras",
                "Sin código: lista las carreras (facultad, título, créditos, duración). Con el código de una carrera "
                        + "(ISW, ADM, PSI, IND...): devuelve su pensum con las materias por período sugerido y sus prerrequisitos.",
                Map.of("codigo", texto("Código de la carrera, por ejemplo ISW")), List.of(), TODOS, this::carreras);

        agregar("consultar_recintos",
                "Lista los recintos (sedes) con dirección, ciudad, teléfono, correo, horario, coordenadas geográficas, "
                        + "cantidad de edificios y aulas.",
                Map.of(), List.of(), TODOS,
                a -> clientes.getLista(CAMPUS, "/api/campus/recintos?activos=true"));

        agregar("buscar_aulas",
                "Busca aulas, laboratorios y auditorios: código, nombre, tipo, capacidad, piso, recursos, edificio y recinto. "
                        + "Úsala para indicar dónde queda un aula o qué espacios hay en un recinto.",
                Map.of("consulta", texto("Código o nombre del aula, por ejemplo B-101 o laboratorio"),
                        "recinto_id", entero("Id del recinto (de consultar_recintos)"),
                        "tipo", enumeracion("Tipo de espacio", List.of("AULA", "LABORATORIO", "AUDITORIO", "TALLER", "SALA"))),
                List.of(), TODOS,
                a -> clientes.getLista(CAMPUS, "/api/campus/aulas?activas=true" + param("&buscar=", a.get("consulta"))
                        + param("&recintoId=", a.get("recinto_id")) + param("&tipo=", a.get("tipo"))));

        // ---------------------------------------------------------------- solo estudiantes (datos propios)
        agregar("consultar_mi_situacion_academica",
                "Situación académica del estudiante conectado: carrera, estado, índice acumulado (escala 4.0), condición "
                        + "académica, créditos aprobados, avance en la carrera, materias aprobadas, reprobadas y en curso, "
                        + "e índice de cada período.",
                Map.of(), List.of(), ESTUDIANTES,
                a -> clientes.getMapa(ACADEMICO, "/api/academico/mi/resumen"));

        agregar("consultar_mis_calificaciones",
                "Récord de notas del estudiante conectado agrupado por período: cada materia con primer parcial (de 25), "
                        + "segundo parcial (de 25), prácticas (de 20), examen final (de 30), nota final, literal y situación "
                        + "(APROBADA, REPROBADA, EN_CURSO, RETIRADA). Solo incluye calificaciones publicadas.",
                Map.of(), List.of(), ESTUDIANTES,
                a -> clientes.getMapa(ACADEMICO, "/api/academico/mi/record"));

        agregar("consultar_mi_horario",
                "Materias inscritas del estudiante conectado en un período (por defecto el período en curso) con días, "
                        + "horas, aula, recinto, docente y modalidad. Para el próximo período usa el id de consultar_periodos.",
                Map.of("periodo_id", entero("Id del período; omítelo para el período en curso")), List.of(), ESTUDIANTES,
                a -> clientes.getLista(ACADEMICO, "/api/academico/mi/inscripciones" + param("?periodoId=", a.get("periodo_id"))));

        agregar("consultar_oferta_inscripcion",
                "Secciones que el estudiante conectado puede inscribir en el período con inscripción abierta: materias de su "
                        + "pensum no aprobadas, con horario, cupo disponible, docente y prerrequisitos pendientes "
                        + "(si tiene pendientes no puede inscribirla). Incluye lo que ya inscribió y sus créditos.",
                Map.of(), List.of(), ESTUDIANTES,
                a -> clientes.getMapa(ACADEMICO, "/api/academico/mi/oferta"));

        agregar("consultar_mi_perfil",
                "Ficha del usuario conectado (estudiante o docente): matrícula o código, carrera, recinto, contacto y estado.",
                Map.of(), List.of(), EnumSet.of(Rol.ESTUDIANTE, Rol.DOCENTE),
                a -> clientes.getMapa(ACADEMICO, "/api/academico/mi/perfil"));

        // ---------------------------------------------------------------- solo docentes
        agregar("consultar_mis_secciones",
                "Secciones asignadas al docente conectado (por defecto todas) con materia, horario, aula, cupo e inscritos.",
                Map.of("periodo_id", entero("Id del período (de consultar_periodos)")), List.of(), DOCENTES,
                a -> clientes.getLista(ACADEMICO, "/api/academico/mi/secciones" + param("?periodoId=", a.get("periodo_id"))));

        agregar("consultar_mi_resumen_docente",
                "Resumen del docente conectado en el período actual: secciones, estudiantes, calificaciones pendientes y sin publicar.",
                Map.of(), List.of(), DOCENTES,
                a -> clientes.getMapa(ACADEMICO, "/api/academico/mi/resumen"));

        // ---------------------------------------------------------------- solo administración
        agregar("consultar_resumen_institucional",
                "Indicadores institucionales: estudiantes activos, docentes, carreras, período actual, secciones e "
                        + "inscripciones, estudiantes e índice promedio por carrera, inscripciones por período y "
                        + "distribución de literales.",
                Map.of(), List.of(), EnumSet.of(Rol.ADMIN),
                a -> clientes.getMapa(ACADEMICO, "/api/academico/resumen"));
    }

    private Object calendario(Map<String, Object> a) {
        if (a.get("desde") == null && a.get("hasta") == null) {
            List<Map<String, Object>> proximos = clientes.getLista(COMUNICACIONES, "/api/comunicaciones/eventos/proximos?dias=120&limite=40");
            if (a.get("tipo") == null) {
                return proximos;
            }
            return proximos.stream().filter(e -> a.get("tipo").equals(e.get("tipo"))).toList();
        }
        return clientes.getLista(COMUNICACIONES, "/api/comunicaciones/eventos?" + param("desde=", a.get("desde"))
                + param("&hasta=", a.get("hasta")) + param("&tipo=", a.get("tipo")));
    }

    private Object carreras(Map<String, Object> a) {
        List<Map<String, Object>> carreras = clientes.getLista(ACADEMICO, "/api/academico/carreras");
        Object codigo = a.get("codigo");
        if (codigo == null || codigo.toString().isBlank()) {
            return carreras;
        }
        Map<String, Object> carrera = carreras.stream()
                .filter(c -> codigo.toString().trim().equalsIgnoreCase(Valores.texto(c, "codigo")))
                .findFirst()
                .orElseThrow(() -> ApiException.noEncontrado("No existe una carrera con el código " + codigo));
        Map<String, Object> r = new LinkedHashMap<>(carrera);
        r.put("pensum", clientes.getLista(ACADEMICO, "/api/academico/carreras/" + carrera.get("id") + "/pensum"));
        return r;
    }

    private void agregar(String nombre, String descripcion, Map<String, Object> propiedades, List<String> requeridas,
            Set<Rol> roles, Function<Map<String, Object>, Object> ejecutar) {
        herramientas.put(nombre, new Herramienta(nombre, descripcion, propiedades, requeridas, roles, ejecutar));
    }

    // ------------------------------------------------------------------ esquemas JSON
    private static Map<String, Object> texto(String descripcion) {
        return Map.of("type", "string", "description", descripcion);
    }

    private static Map<String, Object> fecha(String descripcion) {
        return Map.of("type", "string", "format", "date", "description", descripcion);
    }

    private static Map<String, Object> entero(String descripcion) {
        return Map.of("type", "integer", "description", descripcion);
    }

    private static Map<String, Object> enumeracion(String descripcion, List<String> valores) {
        return Map.of("type", "string", "enum", new ArrayList<>(valores), "description", descripcion);
    }

    private static String q(Object valor) {
        return UriUtils.encodeQueryParam(valor == null ? "" : valor.toString(), java.nio.charset.StandardCharsets.UTF_8);
    }

    /** "&clave=" + valor codificado, o "" si el valor está vacío. */
    private static String param(String prefijo, Object valor) {
        if (valor == null || valor.toString().isBlank()) {
            return "";
        }
        String texto = valor instanceof Number n ? String.valueOf(n.longValue()) : valor.toString().trim();
        return prefijo + q(texto);
    }
}
