package com.sige.asistente.ia;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

import com.sige.comun.datos.Valores;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

/**
 * Modo básico (sin modelo de lenguaje): detecta la intención con palabras clave, consulta las mismas
 * herramientas que usa Claude y arma la respuesta con plantillas. Se usa cuando no hay API key o la API falla.
 */
@Component
public class AsistenteBasico {

    private static final Locale ES = Locale.of("es", "DO");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("d 'de' MMMM 'de' yyyy", ES);
    private static final DateTimeFormatter FECHA_CORTA = DateTimeFormatter.ofPattern("EEE d MMM", ES);
    private static final Pattern CODIGO_AULA = Pattern.compile("\\b([a-z]{1,2}-\\d{3})\\b");
    private static final String CONTACTO = "Oficina de Registro: **registro@uvd.example** · 809-555-0100 ext. 2201 (Edificio C, Recinto Santo Domingo).";

    private final Herramientas herramientas;

    public AsistenteBasico(Herramientas herramientas) {
        this.herramientas = herramientas;
    }

    public Respuesta responder(UsuarioActual u, String pregunta) {
        String p = normalizar(pregunta);
        List<String> usadas = new ArrayList<>();
        Rol rol = u.rol();
        try {
            if (p.matches("^(hola|buenas|buenos dias|buenas tardes|buenas noches|saludos|hey)\\b.{0,15}$")) {
                return Respuesta.basica(saludo(u), usadas);
            }
            // Preguntas sobre cómo hacer algo (trámites, costos, reglas) van a la base de conocimiento aunque mencionen "notas"
            if (contiene(p, "como solicito", "como pido", "como saco", "como obtengo", "como hago", "como se ", "certificacion",
                    "constancia", "carta de", "tramite", "requisito", "cuanto cuesta", "costo", "precio", "que pasa si", "reclam",
                    "revision de", "beca", "graduar", "reglamento", "escala", "como se calcula")) {
                usadas.add("buscar_informacion_institucional");
                return Respuesta.basica(conocimiento(herramientas.ejecutar(rol, "buscar_informacion_institucional",
                        Map.of("consulta", pregunta))), usadas);
            }
            if (rol == Rol.ESTUDIANTE && contiene(p, "nota", "calificacion", "record", "indice", "promedio", "aprob", "reprob", "parcial")) {
                return Respuesta.basica(calificaciones(usar(usadas, rol, "consultar_mis_calificaciones")), usadas);
            }
            if (rol == Rol.ESTUDIANTE && contiene(p, "oferta", "inscribir", "puedo tomar", "disponible", "proximo periodo",
                    "proximo cuatrimestre", "prerrequisito")) {
                return Respuesta.basica(oferta(usar(usadas, rol, "consultar_oferta_inscripcion")), usadas);
            }
            if (rol == Rol.ESTUDIANTE && contiene(p, "horario", "mis clases", "mis materias", "inscrit", "a que hora", "que clase")) {
                return Respuesta.basica(horario(usar(usadas, rol, "consultar_mi_horario")), usadas);
            }
            if (rol == Rol.DOCENTE && contiene(p, "seccion", "mis clases", "mis estudiantes", "calificar", "pendiente")) {
                return Respuesta.basica(secciones(usar(usadas, rol, "consultar_mi_resumen_docente")), usadas);
            }
            if (rol == Rol.ADMIN && contiene(p, "resumen", "estadistica", "indicador", "cuantos estudiantes")) {
                return Respuesta.basica(resumenAdmin(usar(usadas, rol, "consultar_resumen_institucional")), usadas);
            }
            if (contiene(p, "anuncio", "noticia", "aviso", "novedad", "comunicado")) {
                return Respuesta.basica(anuncios(usar(usadas, rol, "consultar_anuncios")), usadas);
            }
            Matcher aula = CODIGO_AULA.matcher(p);
            if (aula.find() || contiene(p, "laboratorio", "auditorio", " aula")) {
                String termino = aula.find(0) ? aula.group(1).toUpperCase() : contiene(p, "laboratorio") ? "laboratorio"
                        : contiene(p, "auditorio") ? "auditorio" : null;
                return Respuesta.basica(aulas(herramientas.ejecutar(rol, "buscar_aulas", termino == null ? Map.of()
                        : Map.of("consulta", termino)), usadas), usadas);
            }
            if (contiene(p, "recinto", "campus", "sede", "direccion", "ubicacion", "donde queda", "como llego", "telefono")) {
                return Respuesta.basica(recintos(usar(usadas, rol, "consultar_recintos")), usadas);
            }
            if (contiene(p, "calendario", "feriado", "cuando empiezan", "inicio de clases", "examenes finales", "proximos eventos")) {
                return Respuesta.basica(calendario(usar(usadas, rol, "consultar_calendario")), usadas);
            }
            usadas.add("buscar_informacion_institucional");
            Object resultados = herramientas.ejecutar(rol, "buscar_informacion_institucional", Map.of("consulta", pregunta));
            return Respuesta.basica(conocimiento(resultados), usadas);
        } catch (ApiException e) {
            return Respuesta.basica("No pude consultar esa información ahora mismo (" + e.getMessage() + "). "
                    + "Intenta de nuevo en unos minutos o comunícate con la " + CONTACTO, usadas);
        }
    }

    // ------------------------------------------------------------------ plantillas
    private static String saludo(UsuarioActual u) {
        String nombre = u.nombre() == null ? "" : " " + u.nombre().split(" ")[0];
        String personal = switch (u.rol()) {
            case ESTUDIANTE -> "\n- Tus **calificaciones**, tu **índice** y tu **horario**\n- Las **materias que puedes inscribir** el próximo período";
            case DOCENTE -> "\n- Tus **secciones** y calificaciones pendientes";
            case ADMIN -> "\n- El **resumen institucional** del período";
        };
        return "¡Hola" + nombre + "! Soy el asistente virtual de la universidad. Puedo ayudarte con:" + personal
                + "\n- **Trámites**: requisitos, pasos y costos\n- El **calendario académico** y los **anuncios**"
                + "\n- La ubicación de **recintos y aulas**\n\n¿Qué necesitas saber?";
    }

    @SuppressWarnings("unchecked")
    private static String calificaciones(Object datos) {
        Map<String, Object> record = (Map<String, Object>) datos;
        Map<String, Object> r = (Map<String, Object>) record.get("resumen");
        List<Map<String, Object>> periodos = (List<Map<String, Object>>) record.get("periodos");
        StringBuilder sb = new StringBuilder();
        sb.append("Tu **índice acumulado** es **").append(r.get("indice")).append("** (").append(r.get("condicion"))
                .append("). Has aprobado **").append(r.get("materiasAprobadas")).append(" materias** (")
                .append(r.get("creditosAprobados")).append(" de ").append(r.get("creditosCarrera"))
                .append(" créditos, ").append(r.get("avance")).append(" % de la carrera).");
        if (periodos != null && !periodos.isEmpty()) {
            // El período en curso (o el último cerrado); no el que está en inscripción, que aún no tiene notas
            Map<String, Object> ultimo = periodos.stream()
                    .filter(p -> !"INSCRIPCION".equals(p.get("periodoEstado")) && !"PLANIFICADO".equals(p.get("periodoEstado")))
                    .reduce((a, b) -> b).orElse(periodos.get(periodos.size() - 1));
            sb.append("\n\n**").append(ultimo.get("periodoNombre")).append(" (").append(ultimo.get("periodoCodigo")).append(")**");
            for (Map<String, Object> m : (List<Map<String, Object>>) ultimo.get("materias")) {
                sb.append("\n- **").append(m.get("materiaCodigo")).append("** ").append(m.get("materiaNombre")).append(": ");
                if (m.get("notaFinal") != null) {
                    sb.append("nota final **").append(numero(m.get("notaFinal"))).append(" (").append(m.get("literal")).append(")**");
                } else if ("RETIRADA".equals(m.get("situacion"))) {
                    sb.append("retirada (R)");
                } else {
                    sb.append(componentes(m)).append(" — en curso");
                }
            }
            List<String> reprobadas = new ArrayList<>();
            for (Map<String, Object> p : periodos) {
                for (Map<String, Object> m : (List<Map<String, Object>>) p.get("materias")) {
                    if ("REPROBADA".equals(m.get("situacion"))) {
                        reprobadas.add(m.get("materiaCodigo") + " (" + p.get("periodoCodigo") + ")");
                    }
                }
            }
            if (!reprobadas.isEmpty()) {
                sb.append("\n\nMaterias reprobadas que debes repetir: ").append(String.join(", ", reprobadas)).append('.');
            }
        }
        return sb.append("\n\nEl récord completo está en el menú **Calificaciones**.").toString();
    }

    private static String componentes(Map<String, Object> m) {
        List<String> partes = new ArrayList<>();
        if (m.get("primerParcial") != null) partes.add("1er parcial " + numero(m.get("primerParcial")) + "/25");
        if (m.get("segundoParcial") != null) partes.add("2do parcial " + numero(m.get("segundoParcial")) + "/25");
        if (m.get("practicas") != null) partes.add("prácticas " + numero(m.get("practicas")) + "/20");
        if (m.get("examenFinal") != null) partes.add("final " + numero(m.get("examenFinal")) + "/30");
        return partes.isEmpty() ? "sin calificaciones publicadas" : String.join(" · ", partes);
    }

    @SuppressWarnings("unchecked")
    private static String oferta(Object datos) {
        Map<String, Object> o = (Map<String, Object>) datos;
        Map<String, Object> periodo = (Map<String, Object>) o.get("periodo");
        if (periodo == null) {
            return "Ahora mismo no hay un período con la inscripción abierta. Revisa las fechas en el menú **Calendario**.";
        }
        List<Map<String, Object>> secciones = (List<Map<String, Object>>) o.get("secciones");
        StringBuilder sb = new StringBuilder("La inscripción del período **").append(periodo.get("nombre")).append(" (")
                .append(periodo.get("codigo")).append(")** está abierta hasta el **").append(fecha(periodo.get("finInscripcion")))
                .append("**. Llevas **").append(o.get("creditosInscritos")).append(" de ").append(periodo.get("maxCreditos"))
                .append(" créditos** inscritos.");
        List<String> disponibles = new ArrayList<>();
        List<String> bloqueadas = new ArrayList<>();
        for (Map<String, Object> s : secciones) {
            String linea = "**" + s.get("materiaCodigo") + "** " + s.get("materiaNombre") + " (sección " + s.get("numero") + ", "
                    + dias(s.get("dias")) + " " + hora(s.get("horaInicio")) + "–" + hora(s.get("horaFin")) + ")";
            if (Valores.bool(s.get("inscrito"))) {
                disponibles.add(linea + " — ya inscrita");
            } else if (s.get("prerrequisitosPendientes") != null) {
                bloqueadas.add(linea + " — te falta aprobar " + s.get("prerrequisitosPendientes"));
            } else {
                disponibles.add(linea + " — " + s.get("disponibles") + " cupos");
            }
        }
        if (!disponibles.isEmpty()) {
            sb.append("\n\n**Puedes inscribir:**\n- ").append(String.join("\n- ", disponibles));
        }
        if (!bloqueadas.isEmpty()) {
            sb.append("\n\n**Aún no puedes inscribir:**\n- ").append(String.join("\n- ", bloqueadas));
        }
        if (secciones.isEmpty()) {
            sb.append("\n\nNo hay secciones abiertas de materias pendientes de tu pensum.");
        }
        return sb.append("\n\nInscríbete desde el menú **Inscripción**.").toString();
    }

    @SuppressWarnings("unchecked")
    private static String horario(Object datos) {
        List<Map<String, Object>> materias = (List<Map<String, Object>>) datos;
        if (materias.isEmpty()) {
            return "No tienes materias inscritas en el período en curso.";
        }
        StringBuilder sb = new StringBuilder("Tus materias del período **").append(materias.get(0).get("periodoCodigo")).append("**:");
        for (Map<String, Object> m : materias) {
            sb.append("\n- **").append(m.get("materiaCodigo")).append("** ").append(m.get("materiaNombre"));
            if ("RETIRADA".equals(m.get("estado"))) {
                sb.append(" — retirada");
                continue;
            }
            sb.append(": ").append(dias(m.get("dias"))).append(' ').append(hora(m.get("horaInicio"))).append('–').append(hora(m.get("horaFin")))
                    .append(m.get("aulaNombre") != null ? " · **" + m.get("aulaNombre") + "**" : " · virtual")
                    .append(m.get("recintoNombre") != null ? " (" + m.get("recintoNombre") + ")" : "")
                    .append(m.get("docenteNombre") != null ? " · " + m.get("docenteNombre") : "");
        }
        return sb.append("\n\nTambién lo ves en el menú **Mi horario**.").toString();
    }

    @SuppressWarnings("unchecked")
    private static String secciones(Object datos) {
        Map<String, Object> r = (Map<String, Object>) datos;
        StringBuilder sb = new StringBuilder("En el período **").append(r.get("periodoActual")).append("** tienes **")
                .append(r.get("secciones")).append(" secciones** con **").append(r.get("estudiantes")).append(" estudiantes**. ")
                .append("Calificaciones finales pendientes: **").append(r.get("calificacionesPendientes")).append("**.");
        for (Map<String, Object> s : (List<Map<String, Object>>) r.get("seccionesActuales")) {
            sb.append("\n- **").append(s.get("materiaCodigo")).append("-").append(s.get("numero")).append("** ")
                    .append(s.get("materiaNombre")).append(": ").append(dias(s.get("dias"))).append(' ').append(hora(s.get("horaInicio")))
                    .append('–').append(hora(s.get("horaFin"))).append(" · ").append(s.get("aulaNombre") == null ? "virtual" : s.get("aulaNombre"))
                    .append(" · ").append(s.get("inscritos")).append(" inscritos");
        }
        return sb.append("\n\nRegistra y publica las notas en **Mis secciones**.").toString();
    }

    @SuppressWarnings("unchecked")
    private static String resumenAdmin(Object datos) {
        Map<String, Object> r = (Map<String, Object>) datos;
        return "Resumen institucional:\n- **" + r.get("estudiantesActivos") + "** estudiantes activos y **" + r.get("docentesActivos")
                + "** docentes\n- **" + r.get("carreras") + "** carreras y **" + r.get("materias") + "** materias\n- Período actual **"
                + r.get("periodoActual") + "**: " + r.get("seccionesActuales") + " secciones y " + r.get("inscripcionesActuales")
                + " inscripciones\n- Inscripción abierta: **" + (r.get("periodoInscripcion") == null ? "ninguna" : r.get("periodoInscripcion"))
                + "** (" + r.get("inscripcionesAbiertas") + " inscripciones)";
    }

    @SuppressWarnings("unchecked")
    private static String anuncios(Object datos) {
        List<Map<String, Object>> anuncios = (List<Map<String, Object>>) datos;
        if (anuncios.isEmpty()) {
            return "No hay anuncios vigentes en este momento.";
        }
        StringBuilder sb = new StringBuilder("Anuncios vigentes:");
        anuncios.stream().limit(5).forEach(a -> sb.append("\n- **").append(a.get("titulo")).append("**: ")
                .append(recortar(String.valueOf(a.get("contenido")), 180)));
        return sb.append("\n\nLos ves completos en el menú **Anuncios**.").toString();
    }

    @SuppressWarnings("unchecked")
    private static String calendario(Object datos) {
        List<Map<String, Object>> eventos = (List<Map<String, Object>>) datos;
        if (eventos.isEmpty()) {
            return "No hay eventos en el calendario de los próximos meses.";
        }
        StringBuilder sb = new StringBuilder("Próximas fechas del calendario académico:");
        eventos.stream().limit(10).forEach(e -> {
            sb.append("\n- **").append(fechaCorta(e.get("fechaInicio")));
            if (e.get("fechaFin") != null && !e.get("fechaFin").equals(e.get("fechaInicio"))) {
                sb.append(" al ").append(fechaCorta(e.get("fechaFin")));
            }
            sb.append("**: ").append(e.get("titulo"));
        });
        return sb.append("\n\nEl calendario completo está en el menú **Calendario**.").toString();
    }

    @SuppressWarnings("unchecked")
    private static String recintos(Object datos) {
        List<Map<String, Object>> recintos = (List<Map<String, Object>>) datos;
        StringBuilder sb = new StringBuilder("Nuestros recintos:");
        for (Map<String, Object> r : recintos) {
            sb.append("\n- **").append(r.get("nombre")).append("**: ").append(r.get("direccion")).append(", ").append(r.get("ciudad"))
                    .append(" · Tel. ").append(r.get("telefono")).append(" · [Ver en el mapa](https://www.openstreetmap.org/?mlat=")
                    .append(r.get("latitud")).append("&mlon=").append(r.get("longitud")).append("#map=17/")
                    .append(r.get("latitud")).append('/').append(r.get("longitud")).append(')');
        }
        return sb.append("\n\nEn el menú **Recintos** puedes ver el mapa y encontrar el más cercano a tu ubicación.").toString();
    }

    @SuppressWarnings("unchecked")
    private static String aulas(Object datos, List<String> usadas) {
        usadas.add("buscar_aulas");
        List<Map<String, Object>> aulas = (List<Map<String, Object>>) datos;
        if (aulas.isEmpty()) {
            return "No encontré esa aula. Revisa el código (por ejemplo **A-101** o **B-102**) o consulta el menú **Recintos**.";
        }
        StringBuilder sb = new StringBuilder(aulas.size() == 1 ? "Ubicación:" : "Encontré estos espacios:");
        aulas.stream().limit(8).forEach(a -> sb.append("\n- **").append(a.get("codigo")).append("** ").append(a.get("nombre"))
                .append(": ").append(a.get("edificioNombre")).append(", piso ").append(a.get("piso")).append(", ")
                .append(a.get("recintoNombre")).append(" · capacidad ").append(a.get("capacidad")));
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
    private static String conocimiento(Object datos) {
        List<Map<String, Object>> resultados = (List<Map<String, Object>>) datos;
        if (resultados.isEmpty()) {
            return "No encontré información sobre eso en la base de conocimiento. Prueba con otras palabras o comunícate con la "
                    + CONTACTO;
        }
        Map<String, Object> mejor = resultados.get(0);
        StringBuilder sb = new StringBuilder("**").append(mejor.get("titulo")).append("**\n\n")
                .append(conVinetas(String.valueOf(mejor.get("contenido"))));
        if (resultados.size() > 1) {
            sb.append("\n\nTambién puede interesarte: ");
            sb.append(String.join(" · ", resultados.stream().skip(1).limit(3).map(r -> String.valueOf(r.get("titulo"))).toList()));
        }
        return sb.toString();
    }

    // ------------------------------------------------------------------ utilidades
    private Object usar(List<String> usadas, Rol rol, String herramienta) {
        usadas.add(herramienta);
        return herramientas.ejecutar(rol, herramienta, Map.of());
    }

    /** Las listas de requisitos/pasos llegan como líneas: se muestran como viñetas. */
    private static String conVinetas(String texto) {
        StringBuilder sb = new StringBuilder();
        boolean enLista = false;
        for (String linea : texto.split("\n")) {
            String l = linea.trim();
            if (l.isEmpty()) {
                continue;
            }
            if (l.endsWith(":") || l.startsWith("Costo:")) {
                sb.append(sb.isEmpty() ? "" : "\n\n").append(l.startsWith("Costo:") ? l : "**" + l + "**");
                enLista = l.endsWith(":");
            } else if (enLista) {
                sb.append("\n- ").append(l);
            } else {
                sb.append(sb.isEmpty() ? "" : "\n\n").append(l);
            }
        }
        return sb.toString();
    }

    static String normalizar(String texto) {
        String n = Normalizer.normalize(texto == null ? "" : texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.toLowerCase(ES).replaceAll("[¿?¡!.,;]", " ").replaceAll("\\s+", " ").trim();
    }

    private static boolean contiene(String texto, String... palabras) {
        for (String p : palabras) {
            if (texto.contains(p)) {
                return true;
            }
        }
        return false;
    }

    private static String fecha(Object iso) {
        return iso == null ? "—" : LocalDate.parse(iso.toString().substring(0, 10)).format(FECHA);
    }

    private static String fechaCorta(Object iso) {
        return iso == null ? "—" : LocalDate.parse(iso.toString().substring(0, 10)).format(FECHA_CORTA);
    }

    private static String hora(Object hhmm) {
        if (hhmm == null) {
            return "";
        }
        LocalTime t = LocalTime.parse(hhmm.toString());
        return t.format(DateTimeFormatter.ofPattern("h:mm a", ES));
    }

    /** "LU,MI" -> "lun y mié" */
    static String dias(Object valor) {
        if (valor == null) {
            return "";
        }
        Map<String, String> nombres = Map.of("LU", "lun", "MA", "mar", "MI", "mié", "JU", "jue", "VI", "vie", "SA", "sáb");
        List<String> lista = java.util.Arrays.stream(valor.toString().split(",")).map(d -> nombres.getOrDefault(d.trim(), d)).toList();
        return lista.size() == 1 ? lista.get(0)
                : String.join(", ", lista.subList(0, lista.size() - 1)) + " y " + lista.get(lista.size() - 1);
    }

    private static String numero(Object valor) {
        double d = ((Number) valor).doubleValue();
        return d == Math.rint(d) ? String.valueOf((long) d) : String.valueOf(d);
    }

    private static String recortar(String texto, int max) {
        return texto.length() <= max ? texto : texto.substring(0, max).replaceAll("\\s+\\S*$", "") + "…";
    }
}
