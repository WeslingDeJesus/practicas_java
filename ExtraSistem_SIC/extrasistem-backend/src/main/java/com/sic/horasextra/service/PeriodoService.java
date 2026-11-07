package com.sic.horasextra.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.EnumSet;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.dto.GrupoReporte;
import com.sic.horasextra.dto.PeriodoRequest;
import com.sic.horasextra.dto.PeriodoResumen;
import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.AccionAprobacion;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.EstadoHoraExtra;
import com.sic.horasextra.model.EstadoPeriodo;
import com.sic.horasextra.model.HoraExtra;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.model.PeriodoNomina;
import com.sic.horasextra.repository.HoraExtraRepository;
import com.sic.horasextra.repository.PeriodoNominaRepository;
import com.sic.horasextra.seguridad.Contexto;
import com.sic.horasextra.seguridad.UsuarioActual;

import lombok.RequiredArgsConstructor;

/**
 * Períodos de nómina. Cerrar un período marca como PAGADAS las horas aprobadas de su rango y
 * bloquea esas fechas. No se puede cerrar mientras haya solicitudes por aprobar en el rango.
 */
@Service
@RequiredArgsConstructor
public class PeriodoService {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final PeriodoNominaRepository repository;
    private final HoraExtraRepository horaExtraRepository;
    private final HoraExtraService horaExtraService;
    private final ReporteService reporteService;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<PeriodoNomina> listar() {
        return repository.findAllByOrderByFechaInicioDesc();
    }

    @Transactional(readOnly = true)
    public PeriodoResumen resumen(Long id) {
        PeriodoNomina p = buscar(id);
        List<HoraExtra> registros = registrosAPagar(p);
        return new PeriodoResumen(p, reporteService.totales(registros), pendientes(p).size(),
                reporteService.porEmpleado(registros));
    }

    @Transactional
    public PeriodoNomina crear(PeriodoRequest req) {
        validarRango(req, null);
        PeriodoNomina p = repository.save(PeriodoNomina.builder()
                .nombre(req.nombre().trim())
                .fechaInicio(req.fechaInicio())
                .fechaFin(req.fechaFin())
                .observaciones(Cambios.limpio(req.observaciones()))
                .estado(EstadoPeriodo.ABIERTO)
                .build());
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.PERIODO, p.getId(), p.getNombre(), rango(p));
        return p;
    }

    @Transactional
    public PeriodoNomina actualizar(Long id, PeriodoRequest req) {
        PeriodoNomina p = buscar(id);
        if (p.getEstado() == EstadoPeriodo.CERRADO) {
            throw new ConflictoException("Un período cerrado no se puede modificar; reábrelo primero");
        }
        validarRango(req, id);
        Cambios cambios = new Cambios()
                .campo("Nombre", p.getNombre(), req.nombre())
                .campo("Inicio", p.getFechaInicio(), req.fechaInicio())
                .campo("Fin", p.getFechaFin(), req.fechaFin())
                .campo("Observaciones", p.getObservaciones(), req.observaciones());
        p.setNombre(req.nombre().trim());
        p.setFechaInicio(req.fechaInicio());
        p.setFechaFin(req.fechaFin());
        p.setObservaciones(Cambios.limpio(req.observaciones()));
        PeriodoNomina guardado = repository.save(p);
        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.PERIODO, id, p.getNombre(), cambios.texto());
        }
        return guardado;
    }

    @Transactional
    public PeriodoNomina cerrar(Long id) {
        UsuarioActual u = Contexto.actual();
        PeriodoNomina p = buscar(id);
        if (p.getEstado() == EstadoPeriodo.CERRADO) {
            throw new ConflictoException("El período ya está cerrado");
        }
        int pendientes = pendientes(p).size();
        if (pendientes > 0) {
            throw new ConflictoException("Hay " + pendientes + (pendientes == 1 ? " solicitud" : " solicitudes")
                    + " por aprobar en el período. Apruébalas o recházalas antes de cerrarlo");
        }
        List<HoraExtra> registros = registrosAPagar(p);
        for (HoraExtra h : registros) {
            h.setEstado(EstadoHoraExtra.PAGADA);
            h.setPeriodo(p);
            horaExtraRepository.save(h);
            horaExtraService.paso(h, AccionAprobacion.PAGAR, EstadoHoraExtra.APROBADA, EstadoHoraExtra.PAGADA, u,
                    "Incluida en " + p.getNombre());
        }
        GrupoReporte t = reporteService.totales(registros);
        p.setEstado(EstadoPeriodo.CERRADO);
        p.setFechaCierre(LocalDateTime.now());
        p.setCerradoPor(u.usuario());
        p.setCantidadRegistros(registros.size());
        p.setTotalHoras(t.horasTotales());
        p.setTotalMonto(t.monto());
        PeriodoNomina cerrado = repository.save(p);
        auditoria.registrar(AccionAuditoria.CERRAR, Modulo.PERIODO, id, p.getNombre(),
                registros.size() + " registros · " + t.horasTotales() + " h · " + t.monto().toPlainString());
        return cerrado;
    }

    /** Solo administradores: devuelve las horas a "Aprobada" para poder corregir la nómina. */
    @Transactional
    public PeriodoNomina reabrir(Long id, String motivo) {
        UsuarioActual u = Contexto.actual();
        PeriodoNomina p = buscar(id);
        if (p.getEstado() != EstadoPeriodo.CERRADO) {
            throw new ConflictoException("El período no está cerrado");
        }
        String nota = Cambios.limpio(motivo);
        if (nota == null) {
            throw new ConflictoException("Indica el motivo de la reapertura");
        }
        for (HoraExtra h : horaExtraRepository.findByPeriodoId(id)) {
            h.setEstado(EstadoHoraExtra.APROBADA);
            h.setPeriodo(null);
            horaExtraRepository.save(h);
            horaExtraService.paso(h, AccionAprobacion.REABRIR, EstadoHoraExtra.PAGADA, EstadoHoraExtra.APROBADA, u,
                    "Reapertura de " + p.getNombre() + ": " + nota);
        }
        p.setEstado(EstadoPeriodo.ABIERTO);
        p.setFechaCierre(null);
        p.setCerradoPor(null);
        p.setCantidadRegistros(null);
        p.setTotalHoras(null);
        p.setTotalMonto((BigDecimal) null);
        PeriodoNomina reabierto = repository.save(p);
        auditoria.registrar(AccionAuditoria.REABRIR, Modulo.PERIODO, id, p.getNombre(), "Motivo: " + nota);
        return reabierto;
    }

    @Transactional
    public void eliminar(Long id) {
        PeriodoNomina p = buscar(id);
        if (p.getEstado() == EstadoPeriodo.CERRADO) {
            throw new ConflictoException("Un período cerrado no se puede eliminar");
        }
        repository.delete(p);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.PERIODO, id, p.getNombre(), rango(p));
    }

    private List<HoraExtra> registrosAPagar(PeriodoNomina p) {
        return p.getEstado() == EstadoPeriodo.CERRADO
                ? horaExtraRepository.findByPeriodoId(p.getId())
                : horaExtraRepository.findByEstadoAndFechaBetween(EstadoHoraExtra.APROBADA, p.getFechaInicio(),
                        p.getFechaFin());
    }

    private List<HoraExtra> pendientes(PeriodoNomina p) {
        return horaExtraRepository.findByEstadoInAndFechaBetween(
                EnumSet.of(EstadoHoraExtra.PENDIENTE, EstadoHoraExtra.APROBADA_SUPERVISOR),
                p.getFechaInicio(), p.getFechaFin());
    }

    private void validarRango(PeriodoRequest req, Long id) {
        if (req.fechaFin().isBefore(req.fechaInicio())) {
            throw new ConflictoException("La fecha de fin no puede ser anterior a la de inicio");
        }
        if (req.fechaInicio().plusDays(62).isBefore(req.fechaFin())) {
            throw new ConflictoException("Un período no puede durar más de 2 meses");
        }
        repository.findByFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(req.fechaFin(), req.fechaInicio())
                .stream()
                .filter(p -> !p.getId().equals(id))
                .findFirst()
                .ifPresent(p -> {
                    throw new ConflictoException("Se solapa con el período " + p.getNombre() + " (" + rango(p) + ")");
                });
    }

    private static String rango(PeriodoNomina p) {
        return FECHA.format(p.getFechaInicio()) + " al " + FECHA.format(p.getFechaFin());
    }

    private PeriodoNomina buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el período con id " + id));
    }
}
