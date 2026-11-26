package com.sige.auth.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.sige.auth.dto.Solicitudes;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.JwtServicio;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

/** Inicio de sesión con bloqueo por intentos fallidos y emisión del JWT. */
@Service
public class AuthService {

    private final Procedimientos sp;
    private final PasswordEncoder encoder;
    private final JwtServicio jwt;
    private final int intentosMaximos;
    private final int minutosBloqueo;

    public AuthService(Procedimientos sp, PasswordEncoder encoder, JwtServicio jwt,
            @Value("${sige.auth.intentos-maximos:5}") int intentosMaximos,
            @Value("${sige.auth.minutos-bloqueo:15}") int minutosBloqueo) {
        this.sp = sp;
        this.encoder = encoder;
        this.jwt = jwt;
        this.intentosMaximos = intentosMaximos;
        this.minutosBloqueo = minutosBloqueo;
    }

    public Map<String, Object> login(Solicitudes.Login datos, String ip) {
        String nombreUsuario = datos.usuario().trim();
        Map<String, Object> u = sp.uno("sp_usuario_por_nombre", nombreUsuario).orElse(null);
        if (u == null) {
            sp.ejecutar("sp_acceso_registrar", null, nombreUsuario, "LOGIN_FALLIDO", ip, "Usuario inexistente");
            throw ApiException.noAutenticado("Usuario o contraseña incorrectos");
        }
        Long id = numero(u.get("id"));
        if (!bool(u.get("activo"))) {
            throw ApiException.noAutenticado("Tu cuenta está desactivada. Comunícate con Registro");
        }
        if (bool(u.get("bloqueado"))) {
            throw ApiException.noAutenticado("Cuenta bloqueada por intentos fallidos. Intenta de nuevo en "
                    + minutosRestantes(u.get("bloqueadoHasta")) + " min o pide a Registro que la desbloquee");
        }
        if (!encoder.matches(datos.password(), (String) u.get("passwordHash"))) {
            Map<String, Object> r = sp.obtener("Usuario no encontrado", "sp_usuario_login_fallido", id, intentosMaximos, minutosBloqueo);
            if (bool(r.get("bloqueado"))) {
                sp.ejecutar("sp_acceso_registrar", id, nombreUsuario, "BLOQUEO", ip, "Bloqueada tras " + intentosMaximos + " intentos");
                throw ApiException.noAutenticado("Demasiados intentos fallidos: la cuenta quedó bloqueada " + minutosBloqueo + " minutos");
            }
            sp.ejecutar("sp_acceso_registrar", id, nombreUsuario, "LOGIN_FALLIDO", ip, "Contraseña incorrecta");
            long restantes = numero(r.get("intentosRestantes"));
            throw ApiException.noAutenticado("Usuario o contraseña incorrectos"
                    + (restantes == 1 ? " (te queda 1 intento)" : restantes == 2 ? " (te quedan 2 intentos)" : ""));
        }

        sp.ejecutar("sp_usuario_login_exitoso", id);
        sp.ejecutar("sp_acceso_registrar", id, nombreUsuario, "LOGIN_OK", ip, null);
        return sesion(u);
    }

    public Map<String, Object> perfilActual() {
        UsuarioActual actual = Contexto.actual();
        return perfil(sp.obtener("El usuario ya no existe", "sp_usuario_obtener", actual.id()));
    }

    /** Cambia la contraseña y devuelve una sesión nueva (el token anterior podía exigir el cambio). */
    public Map<String, Object> cambiarPassword(Solicitudes.CambioPassword datos, String ip) {
        UsuarioActual actual = Contexto.actual();
        Map<String, Object> u = sp.obtener("El usuario ya no existe", "sp_usuario_por_nombre", actual.usuario());
        if (!encoder.matches(datos.actual(), (String) u.get("passwordHash"))) {
            throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta");
        }
        if (datos.actual().equals(datos.nueva())) {
            throw ApiException.invalido("La nueva contraseña debe ser distinta de la actual");
        }
        Map<String, Object> actualizado = sp.obtener("El usuario ya no existe", "sp_usuario_cambiar_password",
                actual.id(), encoder.encode(datos.nueva()), 0);
        sp.ejecutar("sp_acceso_registrar", actual.id(), actual.usuario(), "CAMBIO_PASSWORD", ip, null);
        return sesion(actualizado);
    }

    private Map<String, Object> sesion(Map<String, Object> u) {
        Map<String, Object> perfil = perfil(u);
        UsuarioActual usuario = new UsuarioActual(numero(u.get("id")), (String) u.get("usuario"), (String) u.get("nombre"),
                Rol.valueOf((String) u.get("rol")), (Long) perfil.get("referenciaId"), bool(u.get("debeCambiarPassword")));
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("token", jwt.emitir(usuario));
        r.put("usuario", perfil);
        return r;
    }

    public static Map<String, Object> perfil(Map<String, Object> u) {
        Rol rol = Rol.valueOf((String) u.get("rol"));
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("id", numero(u.get("id")));
        p.put("usuario", u.get("usuario"));
        p.put("nombre", u.get("nombre"));
        p.put("email", u.get("email"));
        p.put("rol", rol.name());
        p.put("rolEtiqueta", rol.getEtiqueta());
        p.put("referenciaId", u.get("referenciaId") == null ? null : numero(u.get("referenciaId")));
        p.put("debeCambiarPassword", bool(u.get("debeCambiarPassword")));
        return p;
    }

    private static long minutosRestantes(Object hasta) {
        if (hasta instanceof LocalDateTime fin) {
            return Math.max(1, Duration.between(LocalDateTime.now(), fin).toMinutes() + 1);
        }
        return 15;
    }

    static boolean bool(Object v) {
        return v instanceof Boolean b ? b : v instanceof Number n && n.intValue() != 0;
    }

    static Long numero(Object v) {
        return v == null ? null : ((Number) v).longValue();
    }
}
