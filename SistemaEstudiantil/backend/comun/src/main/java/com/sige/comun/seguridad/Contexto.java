package com.sige.comun.seguridad;

import java.util.Optional;

import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

import com.sige.comun.error.ApiException;

/** Acceso al usuario (y a su token) de la petición en curso desde cualquier clase. */
public final class Contexto {

    static final String ATRIBUTO_USUARIO = "sige.usuarioActual";
    static final String ATRIBUTO_TOKEN = "sige.token";

    private Contexto() {
    }

    public static UsuarioActual actual() {
        return opcional().orElseThrow(() -> ApiException.noAutenticado("Inicia sesión para continuar"));
    }

    public static Optional<UsuarioActual> opcional() {
        return atributo(ATRIBUTO_USUARIO).map(UsuarioActual.class::cast);
    }

    /** Token JWT recibido, para reenviarlo al llamar a otro microservicio. */
    public static Optional<String> token() {
        return atributo(ATRIBUTO_TOKEN).map(String.class::cast);
    }

    private static Optional<Object> atributo(String nombre) {
        RequestAttributes atributos = RequestContextHolder.getRequestAttributes();
        if (atributos == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(atributos.getAttribute(nombre, RequestAttributes.SCOPE_REQUEST));
    }
}
