package com.sic.horasextra.service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.CambioPasswordRequest;
import com.sic.horasextra.dto.LoginRequest;
import com.sic.horasextra.dto.LoginResponse;
import com.sic.horasextra.dto.PerfilUsuario;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.NoAutenticadoException;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.Sesion;
import com.sic.horasextra.model.Usuario;
import com.sic.horasextra.repository.DepartamentoRepository;
import com.sic.horasextra.repository.SesionRepository;
import com.sic.horasextra.repository.UsuarioRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.SeguridadProperties;
import com.sic.horasextra.seguridad.Tokens;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final String CREDENCIALES_INVALIDAS = "Usuario o contraseña incorrectos";

    private final UsuarioRepository usuarioRepository;
    private final SesionRepository sesionRepository;
    private final DepartamentoRepository departamentoRepository;
    private final PasswordEncoder passwordEncoder;
    private final SeguridadProperties props;
    private final AuditoriaService auditoria;

    /** Los intentos fallidos se guardan aunque el login falle (sin rollback). */
    @Transactional(noRollbackFor = NoAutenticadoException.class)
    public LoginResponse login(LoginRequest req) {
        Usuario u = usuarioRepository.findByUsuarioIgnoreCase(req.usuario().trim())
                .orElseThrow(() -> new NoAutenticadoException(CREDENCIALES_INVALIDAS));
        if (u.isBloqueado()) {
            long minutos = Math.max(1, ChronoUnit.MINUTES.between(LocalDateTime.now(), u.getBloqueadoHasta()) + 1);
            throw new NoAutenticadoException("Cuenta bloqueada por intentos fallidos. Intenta de nuevo en "
                    + minutos + (minutos == 1 ? " minuto" : " minutos") + " o pide a un administrador que la desbloquee");
        }
        if (!passwordEncoder.matches(req.password(), u.getPasswordHash())) {
            u.setIntentosFallidos(u.getIntentosFallidos() + 1);
            if (u.getIntentosFallidos() >= props.intentosMaximos()) {
                u.setIntentosFallidos(0);
                u.setBloqueadoHasta(LocalDateTime.now().plusMinutes(props.minutosBloqueo()));
                auditoria.registrarComo(u.getUsuario(), AccionAuditoria.ACCESO, Modulo.SESION, u.getId(),
                        u.getNombre(), "Cuenta bloqueada " + props.minutosBloqueo() + " minutos por "
                                + props.intentosMaximos() + " intentos fallidos");
            }
            usuarioRepository.save(u);
            throw new NoAutenticadoException(CREDENCIALES_INVALIDAS);
        }
        if (!u.isActivo()) {
            throw new NoAutenticadoException("Tu cuenta está desactivada. Contacta a un administrador");
        }

        LocalDateTime ahora = LocalDateTime.now();
        u.setIntentosFallidos(0);
        u.setBloqueadoHasta(null);
        u.setUltimoAcceso(ahora);
        usuarioRepository.save(u);

        sesionRepository.deleteByExpiraBefore(ahora);
        String token = Tokens.nuevoToken();
        sesionRepository.save(Sesion.builder().tokenHash(Tokens.sha256(token)).usuario(u)
                .creada(ahora).expira(ahora.plusHours(props.horasSesion())).build());
        auditoria.registrarComo(u.getUsuario(), AccionAuditoria.ACCESO, Modulo.SESION, u.getId(), u.getNombre(),
                "Inicio de sesión");
        return new LoginResponse(token, perfil(u));
    }

    /**
     * Comprueba el token de una petición y renueva la expiración (sesión deslizante).
     * Solo escribe en la base si pasaron más de 5 minutos desde la última renovación.
     */
    @Transactional
    public UsuarioActual validar(String token) {
        Sesion s = sesionRepository.findByTokenHash(Tokens.sha256(token))
                .orElseThrow(() -> new NoAutenticadoException("Tu sesión expiró. Vuelve a iniciar sesión"));
        LocalDateTime ahora = LocalDateTime.now();
        if (s.getExpira().isBefore(ahora)) {
            sesionRepository.delete(s);
            throw new NoAutenticadoException("Tu sesión expiró. Vuelve a iniciar sesión");
        }
        Usuario u = s.getUsuario();
        if (!u.isActivo()) {
            sesionRepository.delete(s);
            throw new NoAutenticadoException("Tu cuenta está desactivada. Contacta a un administrador");
        }
        LocalDateTime nuevaExpiracion = ahora.plusHours(props.horasSesion());
        if (ChronoUnit.MINUTES.between(s.getExpira(), nuevaExpiracion) > 5) {
            s.setExpira(nuevaExpiracion);
            sesionRepository.save(s);
        }
        Empleado e = u.getEmpleado();
        return new UsuarioActual(u.getId(), u.getUsuario(), u.getNombre(), u.getRol(),
                e == null ? null : e.getId(), u.isDebeCambiarPassword());
    }

    @Transactional
    public void logout(String token) {
        sesionRepository.findByTokenHash(Tokens.sha256(token)).ifPresent(sesionRepository::delete);
    }

    @Transactional(readOnly = true)
    public PerfilUsuario yo() {
        return perfil(usuarioRepository.findById(Contexto.actual().id())
                .orElseThrow(() -> new NoAutenticadoException("Tu usuario ya no existe")));
    }

    @Transactional
    public PerfilUsuario cambiarPassword(CambioPasswordRequest req) {
        Usuario u = usuarioRepository.findById(Contexto.actual().id())
                .orElseThrow(() -> new NoAutenticadoException("Tu usuario ya no existe"));
        if (!passwordEncoder.matches(req.actual(), u.getPasswordHash())) {
            throw new ConflictoException("La contraseña actual no es correcta");
        }
        if (req.actual().equals(req.nueva())) {
            throw new ConflictoException("La nueva contraseña debe ser distinta de la actual");
        }
        validarPolitica(req.nueva());
        u.setPasswordHash(passwordEncoder.encode(req.nueva()));
        u.setDebeCambiarPassword(false);
        usuarioRepository.save(u);
        auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.USUARIO, u.getId(), u.getNombre(),
                "Cambió su contraseña");
        return perfil(u);
    }

    /** Mínimo 8 caracteres, con al menos una letra y un número. */
    public static void validarPolitica(String password) {
        if (password == null || password.length() < 8 || password.length() > 72
                || !password.matches(".*[A-Za-z].*") || !password.matches(".*\\d.*")) {
            throw new ConflictoException("La contraseña debe tener entre 8 y 72 caracteres, con letras y números");
        }
    }

    private PerfilUsuario perfil(Usuario u) {
        Empleado e = u.getEmpleado();
        boolean supervisa = e != null && departamentoRepository.existsBySupervisorId(e.getId());
        return new PerfilUsuario(u.getId(), u.getUsuario(), u.getNombre(), u.getEmail(), u.getRol(),
                u.getRol().getEtiqueta(), u.getRol().getNivel(),
                e == null ? null : e.getId(),
                e == null ? null : e.getNombreCompleto(),
                e == null ? null : e.getDepartamento().getNombre(),
                e == null ? null : e.getCargo(),
                supervisa, u.isDebeCambiarPassword());
    }
}
