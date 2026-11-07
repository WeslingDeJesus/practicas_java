package com.sic.horasextra.service;

import java.util.HashSet;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.model.Departamento;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.repository.DepartamentoRepository;
import com.sic.horasextra.repository.EmpleadoRepository;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

/**
 * Qué empleados puede ver y gestionar cada nivel:
 * <ul>
 * <li>Empleado: solo a sí mismo.</li>
 * <li>Supervisor: a sí mismo y a los empleados de los departamentos que supervisa.</li>
 * <li>RRHH y administrador: a todos.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
public class AlcanceService {

    private final DepartamentoRepository departamentoRepository;
    private final EmpleadoRepository empleadoRepository;

    /** IDs de empleados visibles, o null si el usuario ve a todos. */
    @Transactional(readOnly = true)
    public Set<Long> empleadosVisibles(UsuarioActual u) {
        if (u.es(Rol.RRHH)) {
            return null;
        }
        Set<Long> ids = new HashSet<>();
        if (u.empleadoId() != null) {
            ids.add(u.empleadoId());
        }
        if (u.es(Rol.SUPERVISOR)) {
            Set<Long> departamentos = departamentosSupervisados(u);
            empleadoRepository.findAll().stream()
                    .filter(e -> departamentos.contains(e.getDepartamento().getId()))
                    .forEach(e -> ids.add(e.getId()));
        }
        return ids;
    }

    @Transactional(readOnly = true)
    public Set<Long> departamentosSupervisados(UsuarioActual u) {
        Set<Long> ids = new HashSet<>();
        if (u.empleadoId() != null) {
            departamentoRepository.findBySupervisorId(u.empleadoId()).forEach(d -> ids.add(d.getId()));
        }
        return ids;
    }

    public boolean puedeVer(UsuarioActual u, Empleado e) {
        Set<Long> visibles = empleadosVisibles(u);
        return visibles == null || visibles.contains(e.getId());
    }

    /** El usuario es supervisor (nivel 2+) del departamento del empleado. */
    public boolean supervisa(UsuarioActual u, Empleado e) {
        if (!u.es(Rol.SUPERVISOR) || u.empleadoId() == null) {
            return false;
        }
        Departamento d = e.getDepartamento();
        return d != null && d.getSupervisor() != null && u.empleadoId().equals(d.getSupervisor().getId());
    }

    /** Puede registrar horas a nombre de este empleado. */
    public boolean puedeRegistrarPara(UsuarioActual u, Empleado e) {
        return u.es(Rol.RRHH) || e.getId().equals(u.empleadoId()) || supervisa(u, e);
    }
}
