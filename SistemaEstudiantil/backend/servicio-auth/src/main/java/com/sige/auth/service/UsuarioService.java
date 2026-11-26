package com.sige.auth.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.sige.auth.dto.Solicitudes;
import com.sige.comun.datos.Procedimientos;
import com.sige.comun.error.ApiException;
import com.sige.comun.seguridad.Claves;
import com.sige.comun.seguridad.Contexto;
import com.sige.comun.seguridad.Rol;
import com.sige.comun.seguridad.UsuarioActual;

/** Administración de cuentas (solo administradores). Todas las operaciones pasan por procedimientos almacenados. */
@Service
public class UsuarioService {

    private static final String NO_EXISTE = "El usuario no existe";

    private final Procedimientos sp;
    private final PasswordEncoder encoder;

    public UsuarioService(Procedimientos sp, PasswordEncoder encoder) {
        this.sp = sp;
        this.encoder = encoder;
    }

    public List<Map<String, Object>> listar(String buscar, String rol) {
        return sp.lista("sp_usuario_listar", buscar, rol);
    }

    public Map<String, Object> obtener(Long id) {
        return sp.obtener(NO_EXISTE, "sp_usuario_obtener", id);
    }

    public Map<String, Object> porReferencia(String rol, Long referenciaId) {
        return sp.obtener("Esa persona no tiene cuenta de usuario", "sp_usuario_por_referencia", rol(rol).name(), referenciaId);
    }

    /** Crea la cuenta con una contraseña temporal (se muestra una sola vez) salvo que se indique una. */
    public Map<String, Object> crear(Solicitudes.Usuario d) {
        Rol rol = rol(d.rol());
        boolean temporal = d.password() == null || d.password().isBlank();
        String password = temporal ? Claves.temporal() : d.password();
        Map<String, Object> creado = sp.obtener(NO_EXISTE, "sp_usuario_crear", d.usuario().trim(), encoder.encode(password),
                d.nombre().trim(), d.email(), rol.name(), d.referenciaId(), 1);
        return conPassword(creado, password);
    }

    public Map<String, Object> actualizar(Long id, Solicitudes.Usuario d) {
        Rol rol = rol(d.rol());
        UsuarioActual yo = Contexto.actual();
        boolean activo = d.activo() == null || d.activo();
        if (yo.id().equals(id) && (rol != yo.rol() || !activo)) {
            throw ApiException.conflicto("No puedes cambiarte el rol ni desactivar tu propia cuenta");
        }
        return sp.obtener(NO_EXISTE, "sp_usuario_actualizar", id, d.nombre().trim(), d.email(), rol.name(),
                d.referenciaId(), activo ? 1 : 0);
    }

    public void eliminar(Long id) {
        if (Contexto.actual().id().equals(id)) {
            throw ApiException.conflicto("No puedes eliminar tu propia cuenta");
        }
        sp.ejecutar("sp_usuario_eliminar", id);
    }

    public Map<String, Object> restablecerPassword(Long id, String ip) {
        Map<String, Object> u = obtener(id);
        String password = Claves.temporal();
        Map<String, Object> actualizado = sp.obtener(NO_EXISTE, "sp_usuario_cambiar_password", id, encoder.encode(password), 1);
        sp.ejecutar("sp_acceso_registrar", id, u.get("usuario"), "RESTABLECIMIENTO",
                ip, "Por " + Contexto.actual().usuario());
        return conPassword(actualizado, password);
    }

    public Map<String, Object> desbloquear(Long id, String ip) {
        Map<String, Object> u = sp.obtener(NO_EXISTE, "sp_usuario_desbloquear", id);
        sp.ejecutar("sp_acceso_registrar", id, u.get("usuario"), "DESBLOQUEO", ip, "Por " + Contexto.actual().usuario());
        return u;
    }

    public List<Map<String, Object>> accesos(int limite) {
        return sp.lista("sp_acceso_listar", Math.max(1, Math.min(limite, 1000)));
    }

    public Map<String, Object> resumen() {
        return sp.uno("sp_usuario_resumen").orElse(Map.of());
    }

    private static Map<String, Object> conPassword(Map<String, Object> usuario, String password) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("usuario", usuario);
        r.put("passwordTemporal", password);
        return r;
    }

    private static Rol rol(String valor) {
        try {
            return Rol.valueOf(valor);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw ApiException.invalido("Rol no válido: " + valor);
        }
    }
}
