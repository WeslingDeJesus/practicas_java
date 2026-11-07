package com.sic.horasextra.seguridad;

import java.util.Optional;

import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

import com.sic.horasextra.exception.NoAutenticadoException;

/** Acceso al usuario de la petición en curso desde cualquier servicio. */
public final class Contexto {

    static final String ATRIBUTO = "usuarioActual";

    private Contexto() {
    }

    public static UsuarioActual actual() {
        return opcional().orElseThrow(() -> new NoAutenticadoException("Inicia sesión para continuar"));
    }

    /** Vacío fuera de una petición HTTP (p. ej. al cargar los datos de ejemplo). */
    public static Optional<UsuarioActual> opcional() {
        RequestAttributes atributos = RequestContextHolder.getRequestAttributes();
        if (atributos == null) {
            return Optional.empty();
        }
        return Optional.ofNullable((UsuarioActual) atributos.getAttribute(ATRIBUTO, RequestAttributes.SCOPE_REQUEST));
    }
}
