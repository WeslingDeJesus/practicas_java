package com.sige.comun.seguridad;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Component;

import com.sige.comun.error.ApiException;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/** Emite (servicio-auth) y valida (todos los servicios) los JWT firmados con HMAC-SHA256. */
@Component
public class JwtServicio {

    private final SecretKey clave;
    private final int horasToken;

    public JwtServicio(SeguridadProperties propiedades) {
        this.clave = Keys.hmacShaKeyFor(propiedades.jwtSecreto().getBytes(StandardCharsets.UTF_8));
        this.horasToken = propiedades.horasToken();
    }

    public String emitir(UsuarioActual u) {
        Instant ahora = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(u.id()))
                .claim("usuario", u.usuario())
                .claim("nombre", u.nombre())
                .claim("rol", u.rol().name())
                .claim("ref", u.referenciaId())
                .claim("cambiarPassword", u.debeCambiarPassword())
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plus(horasToken, ChronoUnit.HOURS)))
                .signWith(clave)
                .compact();
    }

    public UsuarioActual validar(String token) {
        try {
            Claims c = Jwts.parser().verifyWith(clave).build().parseSignedClaims(token).getPayload();
            Number ref = c.get("ref", Number.class);
            return new UsuarioActual(
                    Long.valueOf(c.getSubject()),
                    c.get("usuario", String.class),
                    c.get("nombre", String.class),
                    Rol.valueOf(c.get("rol", String.class)),
                    ref == null ? null : ref.longValue(),
                    Boolean.TRUE.equals(c.get("cambiarPassword", Boolean.class)));
        } catch (ExpiredJwtException e) {
            throw ApiException.noAutenticado("Tu sesión expiró. Vuelve a iniciar sesión");
        } catch (JwtException | IllegalArgumentException e) {
            throw ApiException.noAutenticado("Sesión no válida. Vuelve a iniciar sesión");
        }
    }
}
