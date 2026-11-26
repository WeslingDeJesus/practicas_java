package com.sige.auth.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sige.auth.dto.Solicitudes;
import com.sige.auth.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    /** Público. Devuelve { token, usuario }. */
    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody Solicitudes.Login datos, HttpServletRequest request) {
        return auth.login(datos, ip(request));
    }

    @GetMapping("/yo")
    public Map<String, Object> yo() {
        return auth.perfilActual();
    }

    /** Devuelve una sesión nueva { token, usuario } sin la marca de contraseña temporal. */
    @PostMapping("/password")
    public Map<String, Object> cambiarPassword(@Valid @RequestBody Solicitudes.CambioPassword datos, HttpServletRequest request) {
        return auth.cambiarPassword(datos, ip(request));
    }

    /** Los JWT no se guardan en el servidor: el cliente descarta el token. */
    @PostMapping("/logout")
    public Map<String, Object> logout() {
        return Map.of("ok", true);
    }

    static String ip(HttpServletRequest request) {
        String reenviada = request.getHeader("X-Forwarded-For");
        return reenviada != null && !reenviada.isBlank() ? reenviada.split(",")[0].trim() : request.getRemoteAddr();
    }
}
