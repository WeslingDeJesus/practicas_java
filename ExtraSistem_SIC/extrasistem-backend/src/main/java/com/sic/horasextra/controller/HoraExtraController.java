package com.sic.horasextra.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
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
import com.sic.horasextra.dto.DetalleHoraExtra;
import com.sic.horasextra.dto.HoraExtraRequest;
import com.sic.horasextra.dto.LoteRequest;
import com.sic.horasextra.dto.ResultadoLote;
import com.sic.horasextra.dto.VistaPrevia;
import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.HoraExtra;
import com.sic.horasextra.model.Rol;
import com.sic.horasextra.seguridad.Requiere;
import com.sic.horasextra.service.HoraExtraService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Todos los niveles usan estas rutas; el servicio limita lo que cada uno ve y puede hacer. */
@RestController
@RequestMapping("/api/horas-extra")
@RequiredArgsConstructor
public class HoraExtraController {

    private final HoraExtraService service;

    @GetMapping
    public List<HoraExtra> listar(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(required = false) Long empleadoId,
            @RequestParam(required = false) Long departamentoId,
            @RequestParam(required = false) EstadoHoraExtra estado,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String alcance) {
        return service.listar(new HoraExtraService.Filtro(desde, hasta, empleadoId, departamentoId, estado, q, alcance));
    }

    @GetMapping("/por-aprobar")
    @Requiere(Rol.SUPERVISOR)
    public List<HoraExtra> porAprobar() {
        return service.porAprobar();
    }

    @GetMapping("/{id}")
    public DetalleHoraExtra detalle(@PathVariable Long id) {
        return service.detalle(id);
    }

    /** Calcula horas, tipo de día, monto y avisos de límite sin guardar. */
    @PostMapping("/calcular")
    public VistaPrevia calcular(@Valid @RequestBody HoraExtraRequest req,
            @RequestParam(required = false) Long id) {
        return service.vistaPrevia(req, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HoraExtra crear(@Valid @RequestBody HoraExtraRequest req) {
        return service.crear(req);
    }

    @PutMapping("/{id}")
    public HoraExtra actualizar(@PathVariable Long id, @Valid @RequestBody HoraExtraRequest req) {
        return service.actualizar(id, req);
    }

    @PostMapping("/{id}/aprobar")
    @Requiere(Rol.SUPERVISOR)
    public HoraExtra aprobar(@PathVariable Long id, @Valid @RequestBody(required = false) ComentarioRequest req) {
        return service.aprobar(id, req == null ? null : req.comentario());
    }

    @PostMapping("/{id}/rechazar")
    @Requiere(Rol.SUPERVISOR)
    public HoraExtra rechazar(@PathVariable Long id, @Valid @RequestBody ComentarioRequest req) {
        return service.rechazar(id, req.comentario());
    }

    @PostMapping("/{id}/anular")
    public HoraExtra anular(@PathVariable Long id, @Valid @RequestBody(required = false) ComentarioRequest req) {
        return service.anular(id, req == null ? null : req.comentario());
    }

    @PostMapping("/aprobar-lote")
    @Requiere(Rol.SUPERVISOR)
    public ResultadoLote aprobarLote(@Valid @RequestBody LoteRequest req) {
        return service.aprobarLote(req.ids(), req.comentario());
    }

    @PostMapping("/rechazar-lote")
    @Requiere(Rol.SUPERVISOR)
    public ResultadoLote rechazarLote(@Valid @RequestBody LoteRequest req) {
        return service.rechazarLote(req.ids(), req.comentario());
    }
}
