package com.sic.horasextra.service;

import static com.sic.horasextra.service.Cambios.limpio;
import static com.sic.horasextra.service.Cambios.siNo;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.UsuarioCreado;
import com.sic.horasextra.dto.UsuarioRequest;
import com.sic.horasextra.exception.AccesoDenegadoException;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.model.Usuario;
import com.sic.horasextra.repository.EmpleadoRepository;
import com.sic.horasextra.repository.SesionRepository;
import com.sic.horasextra.repository.UsuarioRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.Tokens;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

/**
 * Administración de cuentas. Reglas de jerarquía:
 * <ul>
 * <li>RRHH crea y edita cuentas de nivel inferior al suyo (empleados y supervisores).</li>
 * <li>El administrador gestiona cualquier cuenta, incluidas otras de administrador.</li>
 * <li>Nadie se desactiva ni se cambia el rol a sí mismo, y siempre queda un administrador activo.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository repository;
    private final EmpleadoRepository empleadoRepository;
    private final SesionRepository sesionRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Usuario> listar() {
        return repository.findAllByOrderByNombreAsc();
    }

    @Transactional
    public UsuarioCreado crear(UsuarioRequest req) {
        UsuarioActual actor = Contexto.actual();
        validarRolAsignable(actor, req.rol());
        String usuario = req.usuario().trim().toLowerCase();
        if (repository.existsByUsuarioIgnoreCase(usuario)) {
            throw new ConflictoException("El usuario " + usuario + " ya existe");
        }
        Empleado empleado = empleado(req.empleadoId(), null);

        String password = limpio(req.password());
        String temporal = null;
        if (password == null) {
            temporal = Tokens.passwordTemporal();
            password = temporal;
        } else {
            AuthService.validarPolitica(password);
        }
        Usuario u = Usuario.builder()
                .usuario(usuario)
                .nombre(req.nombre().trim())
                .email(limpio(req.email()))
                .rol(req.rol())
                .empleado(empleado)
                .activo(req.activo())
                .passwordHash(passwordEncoder.encode(password))
                .debeCambiarPassword(true)
                .build();
        Usuario creado = repository.save(u);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.USUARIO, creado.getId(), creado.getNombre(),
                "Usuario: " + creado.getUsuario() + "\nRol: " + creado.getRol().getEtiqueta()
                        + (empleado == null ? "" : "\nEmpleado: " + empleado.getNombreCompleto()));
        return new UsuarioCreado(creado, temporal);
    }

    @Transactional
    public Usuario actualizar(Long id, UsuarioRequest req) {
        UsuarioActual actor = Contexto.actual();
        Usuario u = buscar(id);
        validarGestionable(actor, u);
        validarRolAsignable(actor, req.rol());
        String usuario = req.usuario().trim().toLowerCase();
        if (repository.existsByUsuarioIgnoreCaseAndIdNot(usuario, id)) {
            throw new ConflictoException("El usuario " + usuario + " ya existe");
        }
        boolean esUnoMismo = u.getId().equals(actor.id());
        if (esUnoMismo && (req.rol() != u.getRol() || !req.activo())) {
            throw new ConflictoException("No puedes cambiar tu propio rol ni desactivar tu cuenta");
        }
        if (u.getRol() == Rol.ADMIN && u.isActivo() && (req.rol() != Rol.ADMIN || !req.activo())
                && repository.countByRolAndActivoTrue(Rol.ADMIN) <= 1) {
            throw new ConflictoException("Debe quedar al menos un administrador activo");
        }
        Empleado empleado = empleado(req.empleadoId(), id);

        Cambios cambios = new Cambios()
                .campo("Usuario", u.getUsuario(), usuario)
                .campo("Nombre", u.getNombre(), req.nombre())
                .campo("Email", u.getEmail(), req.email())
                .campo("Rol", u.getRol().getEtiqueta(), req.rol().getEtiqueta())
                .campo("Empleado", u.getEmpleado() == null ? null : u.getEmpleado().getNombreCompleto(),
                        empleado == null ? null : empleado.getNombreCompleto())
                .campo("Activo", siNo(u.isActivo()), siNo(req.activo()));
        boolean pierdeAcceso = u.isActivo() && !req.activo() || u.getRol() != req.rol();

        u.setUsuario(usuario);
        u.setNombre(req.nombre().trim());
        u.setEmail(limpio(req.email()));
        u.setRol(req.rol());
        u.setEmpleado(empleado);
        u.setActivo(req.activo());
        Usuario actualizado = repository.save(u);
        if (pierdeAcceso && !esUnoMismo) {
            sesionRepository.deleteByUsuarioId(id);
        }
        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.USUARIO, id, actualizado.getNombre(), cambios.texto());
        }
        return actualizado;
    }

    /** Genera una contraseña temporal, desbloquea la cuenta y cierra sus sesiones. */
    @Transactional
    public UsuarioCreado restablecerPassword(Long id) {
        UsuarioActual actor = Contexto.actual();
        Usuario u = buscar(id);
        validarGestionable(actor, u);
        if (u.getId().equals(actor.id())) {
            throw new ConflictoException("Para cambiar tu propia contraseña usa la opción Cambiar contraseña");
        }
        String temporal = Tokens.passwordTemporal();
        u.setPasswordHash(passwordEncoder.encode(temporal));
        u.setDebeCambiarPassword(true);
        u.setIntentosFallidos(0);
        u.setBloqueadoHasta(null);
        repository.save(u);
        sesionRepository.deleteByUsuarioId(id);
        auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.USUARIO, id, u.getNombre(),
                "Contraseña restablecida (temporal)");
        return new UsuarioCreado(u, temporal);
    }

    @Transactional
    public Usuario desbloquear(Long id) {
        UsuarioActual actor = Contexto.actual();
        Usuario u = buscar(id);
        validarGestionable(actor, u);
        u.setIntentosFallidos(0);
        u.setBloqueadoHasta(null);
        auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.USUARIO, id, u.getNombre(), "Cuenta desbloqueada");
        return repository.save(u);
    }

    private static void validarRolAsignable(UsuarioActual actor, Rol rol) {
        if (actor.rol() != Rol.ADMIN && rol.getNivel() >= actor.rol().getNivel()) {
            throw new AccesoDenegadoException("Solo puedes asignar roles de nivel inferior al tuyo");
        }
    }

    private static void validarGestionable(UsuarioActual actor, Usuario u) {
        if (actor.rol() != Rol.ADMIN && u.getRol().getNivel() >= actor.rol().getNivel()) {
            throw new AccesoDenegadoException("Solo puedes gestionar cuentas de nivel inferior al tuyo");
        }
    }

    private Empleado empleado(Long empleadoId, Long usuarioId) {
        if (empleadoId == null) {
            return null;
        }
        Empleado e = empleadoRepository.findById(empleadoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el empleado con id " + empleadoId));
        boolean yaVinculado = usuarioId == null ? repository.existsByEmpleadoId(empleadoId)
                : repository.existsByEmpleadoIdAndIdNot(empleadoId, usuarioId);
        if (yaVinculado) {
            throw new ConflictoException(e.getNombreCompleto() + " ya tiene un usuario");
        }
        return e;
    }

    private Usuario buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el usuario con id " + id));
    }
}
