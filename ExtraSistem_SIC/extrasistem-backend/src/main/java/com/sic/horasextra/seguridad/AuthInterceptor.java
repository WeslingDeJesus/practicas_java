package com.sic.horasextra.seguridad;

import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import com.sic.horasextra.exception.AccesoDenegadoException;
import com.sic.horasextra.exception.NoAutenticadoException;
import com.sic.horasextra.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * Valida el token "Authorization: Bearer ..." de cada petición a /api (salvo el login)
 * y comprueba el nivel mínimo pedido con @Requiere.
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    private final AuthService authService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod()) || !(handler instanceof HandlerMethod metodo)) {
            return true;
        }
        String cabecera = request.getHeader("Authorization");
        if (cabecera == null || !cabecera.startsWith("Bearer ")) {
            throw new NoAutenticadoException("Inicia sesión para continuar");
        }
        UsuarioActual usuario = authService.validar(cabecera.substring(7).trim());
        request.setAttribute(Contexto.ATRIBUTO, usuario);

        boolean rutaDeCuenta = request.getRequestURI().startsWith("/api/auth/");
        if (usuario.debeCambiarPassword() && !rutaDeCuenta) {
            throw new AccesoDenegadoException("Debes cambiar tu contraseña temporal antes de continuar");
        }

        Requiere requiere = metodo.getMethodAnnotation(Requiere.class);
        if (requiere == null) {
            requiere = metodo.getBeanType().getAnnotation(Requiere.class);
        }
        if (requiere != null && !usuario.es(requiere.value())) {
            throw new AccesoDenegadoException("Tu nivel de acceso (" + usuario.rol().getEtiqueta()
                    + ") no permite esta acción");
        }
        return true;
    }
}
