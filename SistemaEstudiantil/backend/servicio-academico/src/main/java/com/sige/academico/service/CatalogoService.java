package com.sige.academico.service;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.sige.academico.dto.Solicitudes;
import com.sige.comun.datos.Procedimientos;

/** Carreras, pensum, materias, prerrequisitos y períodos: todo mediante procedimientos almacenados. */
@Service
public class CatalogoService {

    private final Procedimientos sp;

    public CatalogoService(Procedimientos sp) {
        this.sp = sp;
    }

    // ------------------------------------------------------------ carreras
    public List<Map<String, Object>> carreras(String buscar) {
        return sp.lista("sp_carrera_listar", buscar);
    }

    public Map<String, Object> carrera(Long id) {
        return sp.obtener("La carrera no existe", "sp_carrera_obtener", id);
    }

    public Map<String, Object> crearCarrera(Solicitudes.Carrera c) {
        return sp.obtener("No se pudo crear la carrera", "sp_carrera_crear", c.codigo().trim(), c.nombre().trim(),
                c.facultad().trim(), c.titulo(), c.creditosTotales(), c.duracionPeriodos(), c.descripcion(), c.activa());
    }

    public Map<String, Object> actualizarCarrera(Long id, Solicitudes.Carrera c) {
        return sp.obtener("La carrera no existe", "sp_carrera_actualizar", id, c.codigo().trim(), c.nombre().trim(),
                c.facultad().trim(), c.titulo(), c.creditosTotales(), c.duracionPeriodos(), c.descripcion(), c.activa());
    }

    public void eliminarCarrera(Long id) {
        sp.ejecutar("sp_carrera_eliminar", id);
    }

    public List<Map<String, Object>> pensum(Long carreraId) {
        carrera(carreraId);
        return sp.lista("sp_pensum_listar", carreraId);
    }

    public List<Map<String, Object>> agregarAlPensum(Long carreraId, Solicitudes.PensumItem item) {
        return sp.lista("sp_pensum_agregar", carreraId, item.materiaId(), item.periodoSugerido());
    }

    public void quitarDelPensum(Long carreraId, Long materiaId) {
        sp.ejecutar("sp_pensum_quitar", carreraId, materiaId);
    }

    // ------------------------------------------------------------ materias
    public List<Map<String, Object>> materias(String buscar, Long carreraId) {
        return sp.lista("sp_materia_listar", buscar, carreraId);
    }

    public Map<String, Object> materia(Long id) {
        Map<String, Object> m = new java.util.LinkedHashMap<>(sp.obtener("La materia no existe", "sp_materia_obtener", id));
        m.put("listaPrerrequisitos", sp.lista("sp_prerrequisito_listar", id));
        return m;
    }

    public Map<String, Object> crearMateria(Solicitudes.Materia m) {
        return sp.obtener("No se pudo crear la materia", "sp_materia_crear", m.codigo().trim(), m.nombre().trim(),
                m.creditos(), m.horasTeoricas(), m.horasPracticas(), m.descripcion(), m.activa());
    }

    public Map<String, Object> actualizarMateria(Long id, Solicitudes.Materia m) {
        return sp.obtener("La materia no existe", "sp_materia_actualizar", id, m.codigo().trim(), m.nombre().trim(),
                m.creditos(), m.horasTeoricas(), m.horasPracticas(), m.descripcion(), m.activa());
    }

    public void eliminarMateria(Long id) {
        sp.ejecutar("sp_materia_eliminar", id);
    }

    public List<Map<String, Object>> agregarPrerrequisito(Long materiaId, Long prerrequisitoId) {
        return sp.lista("sp_prerrequisito_agregar", materiaId, prerrequisitoId);
    }

    public void quitarPrerrequisito(Long materiaId, Long prerrequisitoId) {
        sp.ejecutar("sp_prerrequisito_quitar", materiaId, prerrequisitoId);
    }

    // ------------------------------------------------------------ períodos
    public List<Map<String, Object>> periodos() {
        return sp.lista("sp_periodo_listar");
    }

    public Map<String, Object> periodo(Long id) {
        return sp.obtener("El período no existe", "sp_periodo_obtener", id);
    }

    public Map<String, Object> periodoActual() {
        return sp.obtener("No hay un período académico marcado como actual", "sp_periodo_actual");
    }

    public java.util.Optional<Map<String, Object>> periodoInscripcion() {
        return sp.uno("sp_periodo_inscripcion");
    }

    public Map<String, Object> crearPeriodo(Solicitudes.Periodo p) {
        return sp.obtener("No se pudo crear el período", "sp_periodo_crear", p.codigo().trim(), p.nombre().trim(),
                p.fechaInicio(), p.fechaFin(), p.inicioInscripcion(), p.finInscripcion(), p.fechaLimiteRetiro(),
                p.estado(), p.maxCreditos());
    }

    public Map<String, Object> actualizarPeriodo(Long id, Solicitudes.Periodo p) {
        return sp.obtener("El período no existe", "sp_periodo_actualizar", id, p.codigo().trim(), p.nombre().trim(),
                p.fechaInicio(), p.fechaFin(), p.inicioInscripcion(), p.finInscripcion(), p.fechaLimiteRetiro(),
                p.estado(), p.maxCreditos());
    }

    public void eliminarPeriodo(Long id) {
        sp.ejecutar("sp_periodo_eliminar", id);
    }

    public Map<String, Object> marcarActual(Long id) {
        return sp.obtener("El período no existe", "sp_periodo_marcar_actual", id);
    }
}
