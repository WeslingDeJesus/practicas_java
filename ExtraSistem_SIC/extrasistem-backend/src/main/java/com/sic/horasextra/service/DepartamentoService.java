package com.sic.horasextra.service;

import static com.sic.horasextra.service.Cambios.limpio;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.DepartamentoRequest;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Departamento;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.repository.DepartamentoRepository;
import com.sic.horasextra.repository.EmpleadoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DepartamentoService {

    private final DepartamentoRepository repository;
    private final EmpleadoRepository empleadoRepository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Departamento> listar() {
        return repository.findAllByOrderByNombreAsc();
    }

    @Transactional
    public Departamento crear(DepartamentoRequest req) {
        String codigo = limpio(req.codigo()).toUpperCase();
        if (repository.existsByCodigoIgnoreCase(codigo)) {
            throw new ConflictoException("Ya existe un departamento con el código " + codigo);
        }
        if (repository.existsByNombreIgnoreCase(limpio(req.nombre()))) {
            throw new ConflictoException("Ya existe un departamento llamado " + limpio(req.nombre()));
        }
        Departamento d = new Departamento();
        copiar(req, d);
        Departamento creado = repository.save(d);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.DEPARTAMENTO, creado.getId(), creado.getNombre(),
                "Supervisor: " + nombre(creado.getSupervisor()));
        return creado;
    }

    @Transactional
    public Departamento actualizar(Long id, DepartamentoRequest req) {
        Departamento d = buscar(id);
        String codigo = limpio(req.codigo()).toUpperCase();
        if (repository.existsByCodigoIgnoreCaseAndIdNot(codigo, id)) {
            throw new ConflictoException("Ya existe otro departamento con el código " + codigo);
        }
        if (repository.existsByNombreIgnoreCaseAndIdNot(limpio(req.nombre()), id)) {
            throw new ConflictoException("Ya existe otro departamento llamado " + limpio(req.nombre()));
        }
        Empleado nuevoSupervisor = supervisor(req.supervisorId());
        Cambios cambios = new Cambios()
                .campo("Código", d.getCodigo(), codigo)
                .campo("Nombre", d.getNombre(), req.nombre())
                .campo("Centro de costo", d.getCentroCosto(), req.centroCosto())
                .campo("Presupuesto mensual", d.getPresupuestoMensual(), req.presupuestoMensual())
                .campo("Supervisor", nombre(d.getSupervisor()), nombre(nuevoSupervisor))
                .campo("Estado", d.isActivo() ? "Activo" : "Inactivo", req.activo() ? "Activo" : "Inactivo");
        copiar(req, d);
        Departamento actualizado = repository.save(d);
        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.DEPARTAMENTO, id, actualizado.getNombre(),
                    cambios.texto());
        }
        return actualizado;
    }

    @Transactional
    public void eliminar(Long id) {
        Departamento d = buscar(id);
        if (empleadoRepository.existsByDepartamentoId(id)) {
            throw new ConflictoException(d.getNombre() + " tiene empleados. Muévelos o marca el departamento como inactivo");
        }
        repository.delete(d);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.DEPARTAMENTO, id, d.getNombre(), "Código: " + d.getCodigo());
    }

    private void copiar(DepartamentoRequest req, Departamento d) {
        d.setCodigo(limpio(req.codigo()).toUpperCase());
        d.setNombre(limpio(req.nombre()));
        d.setCentroCosto(limpio(req.centroCosto()));
        d.setPresupuestoMensual(req.presupuestoMensual());
        d.setSupervisor(supervisor(req.supervisorId()));
        d.setActivo(req.activo());
    }

    private Empleado supervisor(Long id) {
        if (id == null) {
            return null;
        }
        Empleado e = empleadoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el empleado con id " + id));
        if (!e.isActivo()) {
            throw new ConflictoException(e.getNombreCompleto() + " está inactivo y no puede ser supervisor");
        }
        return e;
    }

    private static String nombre(Empleado e) {
        return e == null ? null : e.getNombreCompleto();
    }

    private Departamento buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el departamento con id " + id));
    }
}
