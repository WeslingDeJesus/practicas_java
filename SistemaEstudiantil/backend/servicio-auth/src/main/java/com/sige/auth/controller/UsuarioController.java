package com.sige.auth.controller;

import java.util.List;
import java.util.Map;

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

import com.sige.auth.dto.Solicitudes;
import com.sige.auth.service.UsuarioService;
import com.sige.comun.seguridad.Requiere;
import com.sige.comun.seguridad.Rol;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

/** Cuentas de usuario. También lo usa servicio-academico al registrar estudiantes y docentes. */
@RestController
@RequestMapping("/api/usuarios")
@Requiere(Rol.ADMIN)
public class UsuarioController {

    private final UsuarioService usuarios;

    public UsuarioController(UsuarioService usuarios) {
        this.usuarios = usuarios;
    }

    @GetMapping
    public List<Map<String, Object>> listar(@RequestParam(required = false) String buscar,
            @RequestParam(required = false) String rol) {
        return usuarios.listar(buscar, rol);
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        return usuarios.resumen();
    }

    @GetMapping("/accesos")
    public List<Map<String, Object>> accesos(@RequestParam(defaultValue = "200") int limite) {
        return usuarios.accesos(limite);
    }

    @GetMapping("/referencia/{rol}/{referenciaId}")
    public Map<String, Object> porReferencia(@PathVariable String rol, @PathVariable Long referenciaId) {
        return usuarios.porReferencia(rol, referenciaId);
    }

    @GetMapping("/{id}")
    public Map<String, Object> obtener(@PathVariable Long id) {
        return usuarios.obtener(id);
    }

    /** Devuelve { usuario, passwordTemporal }. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> crear(@Valid @RequestBody Solicitudes.Usuario datos) {
        return usuarios.crear(datos);
    }

    @PutMapping("/{id}")
    public Map<String, Object> actualizar(@PathVariable Long id, @Valid @RequestBody Solicitudes.Usuario datos) {
        return usuarios.actualizar(id, datos);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        usuarios.eliminar(id);
    }

    @PostMapping("/{id}/restablecer-password")
    public Map<String, Object> restablecer(@PathVariable Long id, HttpServletRequest request) {
        return usuarios.restablecerPassword(id, AuthController.ip(request));
    }

    @PostMapping("/{id}/desbloquear")
    public Map<String, Object> desbloquear(@PathVariable Long id, HttpServletRequest request) {
        return usuarios.desbloquear(id, AuthController.ip(request));
    }
}
