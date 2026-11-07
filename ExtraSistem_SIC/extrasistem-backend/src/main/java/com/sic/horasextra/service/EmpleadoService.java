package com.sic.horasextra.service;

import static com.sic.horasextra.service.Cambios.limpio;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.EmpleadoRequest;
import com.sic.horasextra.exception.AccesoDenegadoException;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Departamento;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.repository.DepartamentoRepository;
import com.sic.horasextra.repository.EmpleadoRepository;
import com.sic.horasextra.repository.HoraExtraRepository;
import com.sic.horasextra.repository.UsuarioRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmpleadoService {

    private final EmpleadoRepository repository;
    private final DepartamentoRepository departamentoRepository;
    private final HoraExtraRepository horaExtraRepository;
    private final UsuarioRepository usuarioRepository;
    private final AlcanceService alcance;
    private final AuditoriaService auditoria;

    /** Empleados visibles para el usuario. El salario solo lo ven RRHH y administradores. */
    @Transactional(readOnly = true)
    public List<Empleado> listar(String q, Long departamentoId, boolean soloActivos) {
        UsuarioActual u = Contexto.actual();
        Set<Long> visibles = alcance.empleadosVisibles(u);
        String texto = q == null || q.isBlank() ? null : q.trim().toLowerCase();
        return repository.findAllByOrderByApellidoAscNombreAsc().stream()
                .filter(e -> visibles == null || visibles.contains(e.getId()))
                .filter(e -> departamentoId == null || e.getDepartamento().getId().equals(departamentoId))
                .filter(e -> !soloActivos || e.isActivo())
                .filter(e -> texto == null || (e.getNombreCompleto() + " " + e.getCodigo() + " " + e.getCedula() + " "
                        + e.getCargo() + " " + e.getDepartamento().getNombre()).toLowerCase().contains(texto))
                .map(e -> u.es(Rol.RRHH) ? e : e.sinSalario())
                .toList();
    }

    @Transactional(readOnly = true)
    public Empleado obtener(Long id) {
        UsuarioActual u = Contexto.actual();
        Empleado e = buscar(id);
        if (!alcance.puedeVer(u, e)) {
            throw new AccesoDenegadoException("No tienes acceso a este empleado");
        }
        return u.es(Rol.RRHH) ? e : e.sinSalario();
    }

    @Transactional
    public Empleado crear(EmpleadoRequest req) {
        String codigo = limpio(req.codigo());
        String cedula = limpio(req.cedula());
        if (repository.existsByCodigoIgnoreCase(codigo)) {
            throw new ConflictoException("Ya existe un empleado con el código " + codigo);
        }
        if (repository.existsByCedula(cedula)) {
            throw new ConflictoException("Ya existe un empleado con la cédula " + cedula);
        }
        Empleado e = new Empleado();
        copiar(req, e);
        Empleado creado = repository.save(e);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.EMPLEADO, creado.getId(), creado.getNombreCompleto(),
                creado.getCargo() + " · " + creado.getDepartamento().getNombre());
        return creado;
    }

    @Transactional
    public Empleado actualizar(Long id, EmpleadoRequest req) {
        Empleado e = buscar(id);
        String codigo = limpio(req.codigo());
        String cedula = limpio(req.cedula());
        if (repository.existsByCodigoIgnoreCaseAndIdNot(codigo, id)) {
            throw new ConflictoException("Ya existe otro empleado con el código " + codigo);
        }
        if (repository.existsByCedulaAndIdNot(cedula, id)) {
            throw new ConflictoException("Ya existe otro empleado con la cédula " + cedula);
        }
        if (!req.activo() && e.isActivo() && departamentoRepository.existsBySupervisorId(id)) {
            throw new ConflictoException(e.getNombreCompleto()
                    + " supervisa un departamento: asigna otro supervisor antes de desactivarlo");
        }
        Departamento nuevoDepto = departamento(req.departamentoId());
        Cambios cambios = new Cambios()
                .campo("Código", e.getCodigo(), codigo)
                .campo("Cédula", e.getCedula(), cedula)
                .campo("Nombre", e.getNombre(), req.nombre())
                .campo("Apellido", e.getApellido(), req.apellido())
                .campo("Cargo", e.getCargo(), req.cargo())
                .campo("Departamento", e.getDepartamento().getNombre(), nuevoDepto.getNombre())
                .campo("Salario", e.getSalarioMensual(), req.salarioMensual())
                .campo("Email", e.getEmail(), req.email())
                .campo("Teléfono", e.getTelefono(), req.telefono())
                .campo("Fecha de ingreso", e.getFechaIngreso(), req.fechaIngreso())
                .campo("Estado", e.isActivo() ? "Activo" : "Inactivo", req.activo() ? "Activo" : "Inactivo");
        copiar(req, e);
        Empleado actualizado = repository.save(e);
        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.EMPLEADO, id, actualizado.getNombreCompleto(),
                    cambios.texto());
        }
        return actualizado;
    }

    /** Con horas registradas, usuario o departamento a cargo no se elimina: se desactiva. */
    @Transactional
    public void eliminar(Long id) {
        Empleado e = buscar(id);
        if (horaExtraRepository.existsByEmpleadoId(id) || usuarioRepository.existsByEmpleadoId(id)
                || departamentoRepository.existsBySupervisorId(id)) {
            throw new ConflictoException(e.getNombreCompleto()
                    + " tiene horas extra, un usuario o un departamento a cargo. Márcalo como inactivo en lugar de eliminarlo");
        }
        repository.delete(e);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.EMPLEADO, id, e.getNombreCompleto(),
                "Código: " + e.getCodigo());
    }

    private void copiar(EmpleadoRequest req, Empleado e) {
        e.setCodigo(limpio(req.codigo()));
        e.setCedula(limpio(req.cedula()));
        e.setNombre(limpio(req.nombre()));
        e.setApellido(limpio(req.apellido()));
        e.setCargo(limpio(req.cargo()));
        e.setDepartamento(departamento(req.departamentoId()));
        e.setSalarioMensual(req.salarioMensual());
        e.setEmail(limpio(req.email()));
        e.setTelefono(limpio(req.telefono()));
        e.setFechaIngreso(req.fechaIngreso());
        e.setActivo(req.activo());
    }

    private Departamento departamento(Long id) {
        return departamentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el departamento con id " + id));
    }

    private Empleado buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el empleado con id " + id));
    }
}
