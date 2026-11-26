package com.sige.academico.service;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.sige.academico.dto.Solicitudes;
import com.sige.comun.cliente.ClienteServicios;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;
import com.sige.comun.error.ApiException;

/**
 * Estudiantes y docentes. Al crearlos se pide a servicio-auth su cuenta de usuario
 * (comunicación entre microservicios con ClienteServicios) y se consulta a servicio-campus el nombre del recinto.
 */
@Service
public class PersonaService {

    private static final Logger log = LoggerFactory.getLogger(PersonaService.class);
    private static final String AUTH = "servicio-auth";
    private static final String CAMPUS = "servicio-campus";

    private final Procedimientos sp;
    private final ClienteServicios clientes;

    public PersonaService(Procedimientos sp, ClienteServicios clientes) {
        this.sp = sp;
        this.clientes = clientes;
    }

    // ------------------------------------------------------------ estudiantes
    public List<Map<String, Object>> estudiantes(String buscar, Long carreraId, String estado) {
        return sp.lista("sp_estudiante_listar", buscar, carreraId, estado);
    }

    public Map<String, Object> estudiante(Long id) {
        return sp.obtener("El estudiante no existe", "sp_estudiante_obtener", id);
    }

    public Map<String, Object> crearEstudiante(Solicitudes.Estudiante e) {
        String recinto = nombreRecinto(e.recintoId());
        Map<String, Object> creado = sp.obtener("No se pudo registrar el estudiante", "sp_estudiante_crear",
                Valores.vacioANulo(e.matricula()), Valores.vacioANulo(e.cedula()), e.nombres().trim(), e.apellidos().trim(),
                e.fechaNacimiento(), Valores.vacioANulo(e.sexo()), e.email(), e.telefono(), e.direccion(), e.carreraId(),
                e.recintoId(), recinto, e.periodoIngresoId(), e.estado());
        return conCuenta("estudiante", creado, e.crearCuenta() == null || e.crearCuenta()
                ? () -> crearCuentaEstudiante(creado) : null);
    }

    public Map<String, Object> actualizarEstudiante(Long id, Solicitudes.Estudiante e) {
        String recinto = nombreRecinto(e.recintoId());
        return sp.obtener("El estudiante no existe", "sp_estudiante_actualizar", id, Valores.vacioANulo(e.cedula()),
                e.nombres().trim(), e.apellidos().trim(), e.fechaNacimiento(), Valores.vacioANulo(e.sexo()), e.email(),
                e.telefono(), e.direccion(), e.carreraId(), e.recintoId(), recinto, e.periodoIngresoId(), e.estado());
    }

    public void eliminarEstudiante(Long id) {
        sp.ejecutar("sp_estudiante_eliminar", id);
    }

    /** Usuario = matrícula. Devuelve { usuario, passwordTemporal }. */
    public Map<String, Object> crearCuentaEstudiante(Map<String, Object> est) {
        Map<String, Object> cuerpo = new HashMap<>();
        cuerpo.put("usuario", est.get("matricula"));
        cuerpo.put("nombre", est.get("nombreCompleto"));
        cuerpo.put("email", est.get("email"));
        cuerpo.put("rol", "ESTUDIANTE");
        cuerpo.put("referenciaId", est.get("id"));
        return resumenCuenta(clientes.post(AUTH, "/api/usuarios", cuerpo));
    }

    public Map<String, Object> cuentaEstudiante(Long id) {
        return cuenta("ESTUDIANTE", id);
    }

    // ------------------------------------------------------------ docentes
    public List<Map<String, Object>> docentes(String buscar, boolean soloActivos) {
        return sp.lista("sp_docente_listar", buscar, soloActivos ? 1 : 0);
    }

    public Map<String, Object> docente(Long id) {
        return sp.obtener("El docente no existe", "sp_docente_obtener", id);
    }

    public Map<String, Object> crearDocente(Solicitudes.Docente d) {
        Map<String, Object> creado = sp.obtener("No se pudo registrar el docente", "sp_docente_crear",
                Valores.vacioANulo(d.codigo()), Valores.vacioANulo(d.cedula()), d.nombres().trim(), d.apellidos().trim(),
                d.email(), d.telefono(), d.especialidad(), d.gradoAcademico(), d.activo());
        return conCuenta("docente", creado, d.crearCuenta() == null || d.crearCuenta()
                ? () -> crearCuentaDocente(creado) : null);
    }

    public Map<String, Object> actualizarDocente(Long id, Solicitudes.Docente d) {
        return sp.obtener("El docente no existe", "sp_docente_actualizar", id, Valores.vacioANulo(d.cedula()),
                d.nombres().trim(), d.apellidos().trim(), d.email(), d.telefono(), d.especialidad(), d.gradoAcademico(),
                d.activo());
    }

    public void eliminarDocente(Long id) {
        sp.ejecutar("sp_docente_eliminar", id);
    }

    /** Usuario = inicial del nombre + primer apellido (msantos); si existe se prueba msantos2, msantos3... */
    public Map<String, Object> crearCuentaDocente(Map<String, Object> doc) {
        String nombres = Valores.texto(doc, "nombres");
        String apellidos = Valores.texto(doc, "apellidos");
        String base = Valores.sinAcentos(nombres).substring(0, 1) + Valores.sinAcentos(apellidos.split(" ")[0]);
        for (int intento = 1; ; intento++) {
            Map<String, Object> cuerpo = new HashMap<>();
            cuerpo.put("usuario", intento == 1 ? base : base + intento);
            cuerpo.put("nombre", doc.get("nombreCompleto"));
            cuerpo.put("email", doc.get("email"));
            cuerpo.put("rol", "DOCENTE");
            cuerpo.put("referenciaId", doc.get("id"));
            try {
                return resumenCuenta(clientes.post(AUTH, "/api/usuarios", cuerpo));
            } catch (ApiException e) {
                boolean nombreOcupado = e.getStatus() == HttpStatus.CONFLICT && e.getMessage().contains("nombre de usuario");
                if (!nombreOcupado || intento >= 9) {
                    throw e;
                }
            }
        }
    }

    public Map<String, Object> cuentaDocente(Long id) {
        return cuenta("DOCENTE", id);
    }

    // ------------------------------------------------------------ apoyo
    private Map<String, Object> cuenta(String rol, Long id) {
        try {
            return clientes.getMapa(AUTH, "/api/usuarios/referencia/" + rol + "/" + id);
        } catch (ApiException e) {
            if (e.getStatus() == HttpStatus.NOT_FOUND) {
                return Map.of("existe", false);
            }
            throw e;
        }
    }

    private String nombreRecinto(Long recintoId) {
        if (recintoId == null) {
            return null;
        }
        return Valores.texto(clientes.getMapa(CAMPUS, "/api/campus/recintos/" + recintoId), "nombre");
    }

    /** La persona ya quedó registrada aunque falle la cuenta: se informa el aviso y se puede crear después. */
    private Map<String, Object> conCuenta(String clave, Map<String, Object> persona,
            java.util.function.Supplier<Map<String, Object>> crearCuenta) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put(clave, persona);
        if (crearCuenta != null) {
            try {
                r.put("cuenta", crearCuenta.get());
            } catch (ApiException e) {
                log.warn("No se pudo crear la cuenta de {} {}: {}", clave, persona.get("id"), e.getMessage());
                r.put("avisoCuenta", "Registro guardado, pero no se pudo crear la cuenta de usuario: " + e.getMessage());
            }
        }
        return r;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> resumenCuenta(Map<String, Object> respuesta) {
        Map<String, Object> usuario = (Map<String, Object>) respuesta.get("usuario");
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("usuario", usuario == null ? null : usuario.get("usuario"));
        r.put("passwordTemporal", respuesta.get("passwordTemporal"));
        return r;
    }
}
