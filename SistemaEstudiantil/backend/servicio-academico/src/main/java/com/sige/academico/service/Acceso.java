package com.sige.academico.service;

import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

/** Reglas de alcance: cada estudiante y docente solo ve lo suyo; el administrador ve todo. */
final class Acceso {

    private Acceso() {
    }

    static Long estudianteActual() {
        UsuarioActual u = Contexto.actual();
        if (u.rol() != Rol.ESTUDIANTE || u.referenciaId() == null) {
            throw ApiException.prohibido("Esta opción es solo para estudiantes");
        }
        return u.referenciaId();
    }

    static Long docenteActual() {
        UsuarioActual u = Contexto.actual();
        if (u.rol() != Rol.DOCENTE || u.referenciaId() == null) {
            throw ApiException.prohibido("Esta opción es solo para docentes");
        }
        return u.referenciaId();
    }

    /** El administrador puede consultar a cualquier estudiante; un estudiante solo a sí mismo. */
    static void verificarEstudiante(Long estudianteId) {
        UsuarioActual u = Contexto.actual();
        if (u.esAdmin()) {
            return;
        }
        if (u.rol() == Rol.ESTUDIANTE && estudianteId.equals(u.referenciaId())) {
            return;
        }
        throw ApiException.prohibido("No tienes acceso a la información de ese estudiante");
    }

    /** Id del docente que actúa, o null si es un administrador (sin restricción de sección). */
    static Long docenteONulo() {
        UsuarioActual u = Contexto.actual();
        return u.esAdmin() ? null : docenteActual();
    }
}
