package com.sic.horasextra.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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

import com.sic.horasextra.dto.ComentarioRequest;
import com.sic.horasextra.dto.PeriodoRequest;
import com.sic.horasextra.dto.PeriodoResumen;
import com.sic.horasextra.dto.ReporteHoras;
import com.sic.horasextra.dto.ResumenPanel;
import com.sic.horasextra.dto.UsuarioCreado;
import com.sic.horasextra.dto.UsuarioRequest;
import com.sic.horasextra.model.PeriodoNomina;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.model.TipoDia;
import com.sic.horasextra.model.Usuario;
import com.sic.horasextra.seguridad.Requiere;
import com.sic.horasextra.service.PeriodoService;
import com.sic.horasextra.service.ReporteService;
import com.sic.horasextra.service.UsuarioService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Reportes, períodos de nómina y usuarios. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AdministracionController {

    private final ReporteService reporteService;
    private final PeriodoService periodoService;
    private final UsuarioService usuarioService;

    // ---------------------------------------------------------------- reportes (todos, según su alcance)

    @GetMapping("/reportes/resumen")
    public ResumenPanel resumen() {
        return reporteService.resumen();
    }

    @GetMapping("/reportes/horas")
    public ReporteHoras reporte(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) Long departamentoId,
            @RequestParam(required = false) Long empleadoId,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) TipoDia tipoDia,
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) String agrupar,
            @RequestParam(defaultValue = "false") boolean detalle) {
        return reporteService.reporte(new ReporteService.FiltroReporte(desde, hasta, departamentoId, empleadoId,
                estado, tipoDia, periodoId, agrupar, detalle));
    }

    @GetMapping("/reportes/horas.csv")
    public ResponseEntity<byte[]> reporteCsv(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) Long departamentoId,
            @RequestParam(required = false) Long empleadoId,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) TipoDia tipoDia,
            @RequestParam(required = false) Long periodoId,
            @RequestParam(required = false) String agrupar,
            @RequestParam(defaultValue = "resumen") String contenido) {
        byte[] csv = reporteService.csv(new ReporteService.FiltroReporte(desde, hasta, departamentoId, empleadoId,
                estado, tipoDia, periodoId, agrupar, true), contenido);
        String archivo = "horas-extra-" + ("detalle".equalsIgnoreCase(contenido) ? "detalle" : "resumen") + "-"
                + LocalDate.now() + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + archivo + "\"")
                .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .body(csv);
    }

    // ---------------------------------------------------------------- períodos de nómina (RRHH)

    @GetMapping("/periodos")
    @Requiere(Rol.RRHH)
    public List<PeriodoNomina> periodos() {
        return periodoService.listar();
    }

    @GetMapping("/periodos/{id}/resumen")
    @Requiere(Rol.RRHH)
    public PeriodoResumen resumenPeriodo(@PathVariable Long id) {
        return periodoService.resumen(id);
    }

    @PostMapping("/periodos")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.RRHH)
    public PeriodoNomina crearPeriodo(@Valid @RequestBody PeriodoRequest req) {
        return periodoService.crear(req);
    }

    @PutMapping("/periodos/{id}")
    @Requiere(Rol.RRHH)
    public PeriodoNomina actualizarPeriodo(@PathVariable Long id, @Valid @RequestBody PeriodoRequest req) {
        return periodoService.actualizar(id, req);
    }

    @PostMapping("/periodos/{id}/cerrar")
    @Requiere(Rol.RRHH)
    public PeriodoNomina cerrarPeriodo(@PathVariable Long id) {
        return periodoService.cerrar(id);
    }

    @PostMapping("/periodos/{id}/reabrir")
    @Requiere(Rol.ADMIN)
    public PeriodoNomina reabrirPeriodo(@PathVariable Long id, @Valid @RequestBody ComentarioRequest req) {
        return periodoService.reabrir(id, req.comentario());
    }

    @DeleteMapping("/periodos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Requiere(Rol.RRHH)
    public void eliminarPeriodo(@PathVariable Long id) {
        periodoService.eliminar(id);
    }

    // ---------------------------------------------------------------- usuarios (RRHH: niveles inferiores; ADMIN: todos)

    @GetMapping("/usuarios")
    @Requiere(Rol.RRHH)
    public List<Usuario> usuarios() {
        return usuarioService.listar();
    }

    @PostMapping("/usuarios")
    @ResponseStatus(HttpStatus.CREATED)
    @Requiere(Rol.RRHH)
    public UsuarioCreado crearUsuario(@Valid @RequestBody UsuarioRequest req) {
        return usuarioService.crear(req);
    }

    @PutMapping("/usuarios/{id}")
    @Requiere(Rol.RRHH)
    public Usuario actualizarUsuario(@PathVariable Long id, @Valid @RequestBody UsuarioRequest req) {
        return usuarioService.actualizar(id, req);
    }

    @PostMapping("/usuarios/{id}/restablecer-password")
    @Requiere(Rol.RRHH)
    public UsuarioCreado restablecerPassword(@PathVariable Long id) {
        return usuarioService.restablecerPassword(id);
    }

    @PostMapping("/usuarios/{id}/desbloquear")
    @Requiere(Rol.RRHH)
    public Usuario desbloquear(@PathVariable Long id) {
        return usuarioService.desbloquear(id);
    }
}
