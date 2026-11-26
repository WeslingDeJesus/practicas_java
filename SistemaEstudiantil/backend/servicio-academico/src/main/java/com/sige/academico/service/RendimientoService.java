package com.sige.academico.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.sige.academico.dto.Solicitudes;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;

/** Calificaciones, récord de notas, índice académico y resúmenes de los paneles. */
@Service
public class RendimientoService {

    private final Procedimientos sp;
    private final SeccionService secciones;

    public RendimientoService(Procedimientos sp, SeccionService secciones) {
        this.sp = sp;
        this.secciones = secciones;
    }

    public Map<String, Object> registrarCalificacion(Long inscripcionId, Solicitudes.Calificacion c) {
        return sp.obtener("La inscripción no existe", "sp_calificacion_registrar", inscripcionId, c.primerParcial(),
                c.segundoParcial(), c.practicas(), c.examenFinal(), Acceso.docenteONulo());
    }

    public Map<String, Object> publicar(Long seccionId) {
        secciones.verificarDocenteDe(secciones.obtener(seccionId));
        return sp.obtener("La sección no existe", "sp_calificacion_publicar", seccionId, Acceso.docenteONulo());
    }

    /**
     * Récord agrupado por período: [{ periodoCodigo, periodoNombre, indice, materias: [...] }].
     * El estudiante solo ve calificaciones publicadas.
     */
    public Map<String, Object> record(Long estudianteId) {
        Acceso.verificarEstudiante(estudianteId);
        boolean soloPublicadas = !com.sige.comun.seguridad.Contexto.actual().esAdmin();
        List<Map<String, Object>> filas = sp.lista("sp_record_estudiante", estudianteId, soloPublicadas ? 1 : 0);
        Map<String, Map<String, Object>> porPeriodo = new LinkedHashMap<>();
        for (Map<String, Object> f : filas) {
            Map<String, Object> grupo = porPeriodo.computeIfAbsent(Valores.texto(f, "periodoCodigo"), k -> {
                Map<String, Object> g = new LinkedHashMap<>();
                g.put("periodoId", f.get("periodoId"));
                g.put("periodoCodigo", f.get("periodoCodigo"));
                g.put("periodoNombre", f.get("periodoNombre"));
                g.put("periodoEstado", f.get("periodoEstado"));
                g.put("materias", new ArrayList<Map<String, Object>>());
                return g;
            });
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> materias = (List<Map<String, Object>>) grupo.get("materias");
            materias.add(f);
        }
        Map<String, Double> indices = new LinkedHashMap<>();
        for (Map<String, Object> p : sp.lista("sp_indice_por_periodo", estudianteId)) {
            Object indice = p.get("indice");
            indices.put(Valores.texto(p, "periodoCodigo"), indice == null ? null : ((Number) indice).doubleValue());
        }
        porPeriodo.forEach((codigo, g) -> g.put("indice", indices.get(codigo)));

        Map<String, Object> r = new LinkedHashMap<>();
        r.put("resumen", indice(estudianteId));
        r.put("periodos", new ArrayList<>(porPeriodo.values()));
        return r;
    }

    /** Índice acumulado, créditos aprobados, avance y condición académica. */
    public Map<String, Object> indice(Long estudianteId) {
        Acceso.verificarEstudiante(estudianteId);
        Map<String, Object> r = new LinkedHashMap<>(sp.obtener("El estudiante no existe", "sp_indice_estudiante", estudianteId));
        double indice = ((Number) r.getOrDefault("indice", 0)).doubleValue();
        long aprobadas = Valores.numero(r, "materiasAprobadas");
        r.put("condicion", aprobadas == 0 ? "Sin calificaciones finales"
                : indice >= 3.5 ? "Excelente (cuadro de honor)"
                : indice >= 2.0 ? "Normal"
                : "Prueba académica");
        r.put("evolucion", sp.lista("sp_indice_por_periodo", estudianteId));
        return r;
    }

    public Map<String, Object> resumenAdmin() {
        Map<String, Object> r = new LinkedHashMap<>(sp.uno("sp_resumen_admin").orElse(Map.of()));
        r.put("porCarrera", sp.lista("sp_resumen_por_carrera"));
        r.put("inscripcionesPorPeriodo", sp.lista("sp_resumen_inscripciones_periodos"));
        r.put("literales", sp.lista("sp_resumen_literales", Valores.numero(r.get("periodoActualId"))));
        return r;
    }

    public Map<String, Object> resumenDocente(Long docenteId) {
        Map<String, Object> r = new LinkedHashMap<>(sp.obtener("El docente no existe", "sp_resumen_docente", docenteId));
        Object periodoId = sp.uno("sp_periodo_actual").map(p -> p.get("id")).orElse(null);
        r.put("seccionesActuales", periodoId == null ? List.of()
                : sp.lista("sp_seccion_listar", periodoId, null, docenteId, null));
        return r;
    }
}
