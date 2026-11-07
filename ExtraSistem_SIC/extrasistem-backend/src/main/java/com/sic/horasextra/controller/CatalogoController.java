package com.sic.horasextra.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sic.horasextra.dto.DepartamentoRequest;
import com.sic.horasextra.dto.EmpleadoRequest;
import com.sic.horasextra.model.Auditoria;
import com.sic.horasextra.model.Configuracion;
import com.sic.horasextra.model.Departamento;
import com.sic.horasextra.model.Empleado;
import com.sic.horasextra.model.Feriado;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.seguridad.Requiere;
import com.sic.horasextra.service.AuditoriaService;
import com.sic.horasextra.service.ConfiguracionService;
import com.sic.horasextra.service.DepartamentoService;
import com.sic.horasextra.service.EmpleadoService;
import com.sic.horasextra.service.FeriadoService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Empleados, departamentos, feriados, configuración y auditoría. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogoController {

    private final EmpleadoService empleadoService;
    private final DepartamentoService departamentoService;
    private final FeriadoService feriadoService;
    private final ConfiguracionService configuracionService;
    private final AuditoriaService auditoriaService;

    // ---------------------------------------------------------------- empleados

    /** Supervisores ven a su equipo (sin salarios); RRHH y administradores, a todos. */
    @GetMapping("/empleados")
    @Requiere(Rol.SUPERVISOR)
    public List<Empleado> empleados(@RequestParam(required = false) String q,
            @RequestParam(required = false) Long departamentoId,
            @RequestParam(defaultValue = "false") boolean activos) {
        return empleadoService.listar(q, departamentoId, activos);
    }

    @GetMapping("/empleados/{id}")
    public Empleado empleado(@PathVariable Long id) {
        return empleadoService.obtener(id);
    }

    @PostMapping("/empleados")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.RRHH)
    public Empleado crearEmpleado(@Valid @RequestBody EmpleadoRequest req) {
        return empleadoService.crear(req);
    }

    @PutMapping("/empleados/{id}")
    @Requiere(Rol.RRHH)
    public Empleado actualizarEmpleado(@PathVariable Long id, @Valid @RequestBody EmpleadoRequest req) {
        return empleadoService.actualizar(id, req);
    }

    @DeleteMapping("/empleados/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.RRHH)
    public void eliminarEmpleado(@PathVariable Long id) {
        empleadoService.eliminar(id);
    }

    // ---------------------------------------------------------------- departamentos

    @GetMapping("/departamentos")
    public List<Departamento> departamentos() {
        return departamentoService.listar();
    }

    @PostMapping("/departamentos")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.RRHH)
    public Departamento crearDepartamento(@Valid @RequestBody DepartamentoRequest req) {
        return departamentoService.crear(req);
    }

    @PutMapping("/departamentos/{id}")
    @Requiere(Rol.RRHH)
    public Departamento actualizarDepartamento(@PathVariable Long id, @Valid @RequestBody DepartamentoRequest req) {
        return departamentoService.actualizar(id, req);
    }

    @DeleteMapping("/departamentos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.RRHH)
    public void eliminarDepartamento(@PathVariable Long id) {
        departamentoService.eliminar(id);
    }

    // ---------------------------------------------------------------- feriados

    @GetMapping("/feriados")
    public List<Feriado> feriados(@RequestParam(required = false) Integer anio) {
        return feriadoService.listar(anio);
    }

    @PostMapping("/feriados")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.RRHH)
    public Feriado crearFeriado(@Valid @RequestBody Feriado feriado) {
        return feriadoService.crear(feriado);
    }

    @DeleteMapping("/feriados/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.RRHH)
    public void eliminarFeriado(@PathVariable Long id) {
        feriadoService.eliminar(id);
    }

    // ---------------------------------------------------------------- configuración y auditoría

    /** Todos la leen (límites, moneda, horario nocturno); solo el administrador la cambia. */
    @GetMapping("/configuracion")
    public Configuracion configuracion() {
        return configuracionService.obtener();
    }

    @PutMapping("/configuracion")
    @Requiere(Rol.ADMIN)
    public Configuracion actualizarConfiguracion(@Valid @RequestBody Configuracion configuracion) {
        return configuracionService.actualizar(configuracion);
    }

    @GetMapping("/auditoria")
    @Requiere(Rol.RRHH)
    public List<Auditoria> auditoria(@RequestParam(required = false) Modulo modulo) {
        return auditoriaService.listar(modulo);
    }
}
