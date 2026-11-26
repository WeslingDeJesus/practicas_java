package com.sige.academico.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.sige.academico.dto.Solicitudes;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;

/**
 * Inscripción y retiro de materias. Las validaciones (pensum, prerrequisitos, cupo, choques de horario,
 * máximo de créditos, fechas) están en el procedimiento almacenado sp_inscripcion_crear.
 */
@Service
public class InscripcionService {

    private final Procedimientos sp;
    private final CatalogoService catalogo;

    public InscripcionService(Procedimientos sp, CatalogoService catalogo) {
        this.sp = sp;
        this.catalogo = catalogo;
    }

    public Map<String, Object> inscribir(Solicitudes.Inscripcion datos) {
        boolean admin = Contexto.actual().esAdmin();
        Long estudianteId = admin ? datos.estudianteId() : Acceso.estudianteActual();
        if (estudianteId == null) {
            throw ApiException.invalido("Indica el estudiante");
        }
        return sp.obtener("No se pudo inscribir", "sp_inscripcion_crear", estudianteId, datos.seccionId(), admin ? 1 : 0);
    }

    public Map<String, Object> retirar(Long inscripcionId) {
        boolean admin = Contexto.actual().esAdmin();
        Long estudianteId = admin ? null : Acceso.estudianteActual();
        return sp.obtener("La inscripción no existe", "sp_inscripcion_retirar", inscripcionId, estudianteId, admin ? 1 : 0);
    }

    /** Materias inscritas del estudiante en el período (por defecto el actual). */
    public List<Map<String, Object>> deEstudiante(Long estudianteId, Long periodoId) {
        Acceso.verificarEstudiante(estudianteId);
        return sp.lista("sp_inscripcion_listar_estudiante", estudianteId, periodoId);
    }

    /**
     * Oferta para el estudiante en el período indicado o, si no se indica, en el que tiene la inscripción abierta.
     * Devuelve { periodo, secciones, creditosInscritos }.
     */
    public Map<String, Object> oferta(Long estudianteId, Long periodoId) {
        Acceso.verificarEstudiante(estudianteId);
        Map<String, Object> periodo = periodoId != null ? catalogo.periodo(periodoId) : catalogo.periodoInscripcion().orElse(null);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("periodo", periodo);
        if (periodo == null) {
            r.put("secciones", List.of());
            r.put("inscritas", List.of());
            r.put("creditosInscritos", 0);
            return r;
        }
        Long id = Valores.numero(periodo, "id");
        List<Map<String, Object>> inscritas = sp.lista("sp_inscripcion_listar_estudiante", estudianteId, id);
        r.put("secciones", sp.lista("sp_oferta_estudiante", estudianteId, id));
        r.put("inscritas", inscritas);
        r.put("creditosInscritos", inscritas.stream()
                .filter(i -> "INSCRITA".equals(i.get("estado")))
                .mapToLong(i -> Valores.numero(i, "creditos")).sum());
        return r;
    }
}
