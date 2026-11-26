package com.sige.academico.service;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.sige.academico.dto.Solicitudes;
import com.sige.comun.cliente.ClienteServicios;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

/**
 * Secciones (oferta académica). El aula se valida contra servicio-campus: se guarda su nombre y recinto,
 * y el cupo no puede superar la capacidad del aula.
 */
@Service
public class SeccionService {

    private final Procedimientos sp;
    private final ClienteServicios clientes;

    public SeccionService(Procedimientos sp, ClienteServicios clientes) {
        this.sp = sp;
        this.clientes = clientes;
    }

    public List<Map<String, Object>> listar(Long periodoId, Long materiaId, Long docenteId, String buscar) {
        return sp.lista("sp_seccion_listar", periodoId, materiaId, docenteId, buscar);
    }

    public Map<String, Object> obtener(Long id) {
        return sp.obtener("La sección no existe", "sp_seccion_obtener", id);
    }

    public Map<String, Object> crear(Solicitudes.Seccion s) {
        Aula aula = aula(s);
        return sp.obtener("No se pudo crear la sección", "sp_seccion_crear", s.materiaId(), s.periodoId(), s.docenteId(),
                Valores.vacioANulo(s.numero()), modalidad(s), aula.recintoId, aula.recintoNombre, aula.id, aula.nombre,
                dias(s.dias()), s.horaInicio(), s.horaFin(), s.cupo(), s.estado());
    }

    public Map<String, Object> actualizar(Long id, Solicitudes.Seccion s) {
        Aula aula = aula(s);
        return sp.obtener("La sección no existe", "sp_seccion_actualizar", id, s.materiaId(), s.periodoId(), s.docenteId(),
                Valores.vacioANulo(s.numero()), modalidad(s), aula.recintoId, aula.recintoNombre, aula.id, aula.nombre,
                dias(s.dias()), s.horaInicio(), s.horaFin(), s.cupo(), s.estado());
    }

    public void eliminar(Long id) {
        sp.ejecutar("sp_seccion_eliminar", id);
    }

    /** Lista de clase: el administrador o el docente de la sección. */
    public List<Map<String, Object>> estudiantes(Long seccionId) {
        verificarDocenteDe(obtener(seccionId));
        return sp.lista("sp_inscripcion_listar_seccion", seccionId);
    }

    /** Lanza 403 si quien llama es docente y la sección no es suya. */
    public void verificarDocenteDe(Map<String, Object> seccion) {
        UsuarioActual u = Contexto.actual();
        if (u.rol() == Rol.DOCENTE && !u.referenciaId().equals(Valores.numero(seccion, "docenteId"))) {
            throw ApiException.prohibido("Esta sección no está asignada a ti");
        }
    }

    private record Aula(Long id, String nombre, Long recintoId, String recintoNombre) {
    }

    private Aula aula(Solicitudes.Seccion s) {
        if ("VIRTUAL".equals(modalidad(s)) || s.aulaId() == null) {
            return new Aula(null, null, null, null);
        }
        Map<String, Object> a = clientes.getMapa("servicio-campus", "/api/campus/aulas/" + s.aulaId());
        if (!Valores.bool(a.get("activa"))) {
            throw ApiException.conflicto("El aula " + a.get("codigo") + " no está disponible");
        }
        Long capacidad = Valores.numero(a, "capacidad");
        if (capacidad != null && s.cupo() > capacidad) {
            throw ApiException.conflicto("El cupo (" + s.cupo() + ") supera la capacidad del aula " + a.get("codigo")
                    + " (" + capacidad + ")");
        }
        return new Aula(s.aulaId(), a.get("codigo") + " · " + a.get("edificioNombre"),
                Valores.numero(a, "recintoId"), Valores.texto(a, "recintoNombre"));
    }

    private static String modalidad(Solicitudes.Seccion s) {
        return s.modalidad() == null ? "PRESENCIAL" : s.modalidad();
    }

    /** " lu, mi " -> "LU,MI" */
    private static String dias(String dias) {
        return String.join(",", java.util.Arrays.stream(dias.split(","))
                .map(String::trim).map(String::toUpperCase).filter(d -> !d.isEmpty()).toList());
    }
}
