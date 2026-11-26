package com.sige.comun.seguridad;

import java.util.Arrays;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import com.sige.comun.error.ApiException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Valida "Authorization: Bearer &lt;jwt&gt;" en cada petición a /api (salvo las rutas públicas)
 * y comprueba los roles pedidos con {@link Requiere}.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    private final JwtServicio jwt;

    public AuthInterceptor(JwtServicio jwt) {
        this.jwt = jwt;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod()) || !(handler instanceof HandlerMethod metodo)) {
            return true;
        }
        String cabecera = request.getHeader("Authorization");
        if (cabecera == null || !cabecera.startsWith("Bearer ")) {
            throw ApiException.noAutenticado("Inicia sesión para continuar");
        }
        String token = cabecera.substring(7).trim();
        UsuarioActual usuario = jwt.validar(token);
        request.setAttribute(Contexto.ATRIBUTO_USUARIO, usuario);
        request.setAttribute(Contexto.ATRIBUTO_TOKEN, token);

        if (usuario.debeCambiarPassword() && !request.getRequestURI().startsWith("/api/auth/")) {
            throw ApiException.prohibido("Debes cambiar tu contraseña temporal antes de continuar");
        }

        Requiere requiere = metodo.getMethodAnnotation(Requiere.class);
        if (requiere == null) {
            requiere = metodo.getBeanType().getAnnotation(Requiere.class);
        }
        if (requiere != null && !usuario.es(requiere.value())) {
            String permitidos = Arrays.stream(requiere.value()).map(Rol::getEtiqueta).collect(Collectors.joining(", "));
            throw ApiException.prohibido("Esta opción es solo para: " + permitidos);
        }
        return true;
    }
}
