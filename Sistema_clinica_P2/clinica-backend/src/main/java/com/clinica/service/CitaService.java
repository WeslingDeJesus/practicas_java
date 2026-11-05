package com.clinica.service;

import static com.clinica.service.Cambios.limpio;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.dto.CitaRequest;
import com.clinica.exception.ConflictoException;
import com.clinica.exception.RecursoNoEncontradoException;
import com.clinica.model.AccionAuditoria;
import com.clinica.model.Cita;
import com.clinica.model.EstadoCita;
import com.clinica.model.Medico;
import com.clinica.model.Modulo;
import com.clinica.model.Paciente;
import com.clinica.repository.CitaRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CitaService {

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final CitaRepository repository;
    private final PacienteService pacienteService;
    private final MedicoService medicoService;
    private final AuditoriaService auditoria;

    /** Citas entre dos fechas (por defecto, hoy), con filtros opcionales por médico y estado. */
    @Transactional(readOnly = true)
    public List<Cita> listar(LocalDate desde, LocalDate hasta, Long medicoId, EstadoCita estado) {
        LocalDate d = desde != null ? desde : LocalDate.now();
        LocalDate h = hasta != null && !hasta.isBefore(d) ? hasta : d;
        return repository.findByFechaHoraBetweenOrderByFechaHoraAsc(d.atStartOfDay(), h.plusDays(1).atStartOfDay())
                .stream()
                .filter(c -> c.getFechaHora().isBefore(h.plusDays(1).atStartOfDay()))
                .filter(c -> medicoId == null || c.getMedico().getId().equals(medicoId))
                .filter(c -> estado == null || c.getEstado() == estado)
                .toList();
    }

    @Transactional(readOnly = true)
    public Cita obtener(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la cita con id " + id));
    }

    @Transactional
    public Cita crear(CitaRequest req) {
        Paciente paciente = pacienteService.obtener(req.pacienteId());
        Medico medico = medicoService.obtener(req.medicoId());
        validarNoPasada(req.fechaHora());
        validarHorario(null, paciente, medico, req.fechaHora(), req.duracionMinutos());

        Cita cita = repository.save(Cita.builder()
                .paciente(paciente)
                .medico(medico)
                .fechaHora(req.fechaHora())
                .duracionMinutos(req.duracionMinutos())
                .motivo(limpio(req.motivo()))
                .notas(limpio(req.notas()))
                .estado(EstadoCita.PROGRAMADA)
                .build());
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.CITA, cita.getId(), descripcion(cita),
                medico.nombreCompleto() + " · " + cita.getFechaHora().format(FECHA_HORA));
        return cita;
    }

    @Transactional
    public Cita actualizar(Long id, CitaRequest req) {
        Cita cita = obtener(id);
        if (cita.getEstado().esFinal()) {
            throw new ConflictoException("No se puede modificar una cita " + nombreEstado(cita.getEstado()));
        }
        Paciente paciente = pacienteService.obtener(req.pacienteId());
        Medico medico = medicoService.obtener(req.medicoId());
        boolean cambiaHorario = !cita.getFechaHora().equals(req.fechaHora())
                || cita.getDuracionMinutos() != req.duracionMinutos()
                || !cita.getMedico().getId().equals(medico.getId())
                || !cita.getPaciente().getId().equals(paciente.getId());
        if (!cita.getFechaHora().equals(req.fechaHora())) {
            validarNoPasada(req.fechaHora());
        }
        if (cambiaHorario) {
            validarHorario(id, paciente, medico, req.fechaHora(), req.duracionMinutos());
        }

        Cambios cambios = new Cambios()
                .campo("Paciente", cita.getPaciente().nombreCompleto(), paciente.nombreCompleto())
                .campo("Médico", cita.getMedico().nombreCompleto(), medico.nombreCompleto())
                .campo("Fecha", cita.getFechaHora().format(FECHA_HORA), req.fechaHora().format(FECHA_HORA))
                .campo("Duración", cita.getDuracionMinutos() + " min", req.duracionMinutos() + " min")
                .campo("Motivo", cita.getMotivo(), req.motivo())
                .campo("Notas", cita.getNotas(), req.notas());

        cita.setPaciente(paciente);
        cita.setMedico(medico);
        cita.setFechaHora(req.fechaHora());
        cita.setDuracionMinutos(req.duracionMinutos());
        cita.setMotivo(limpio(req.motivo()));
        cita.setNotas(limpio(req.notas()));
        Cita actualizada = repository.save(cita);

        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.CITA, id, descripcion(actualizada), cambios.texto());
        }
        return actualizada;
    }

    /**
     * Confirmar, cancelar o marcar inasistencia. Una cita solo pasa a COMPLETADA
     * al registrar su consulta (ver ConsultaService).
     */
    @Transactional
    public Cita cambiarEstado(Long id, EstadoCita nuevo) {
        Cita cita = obtener(id);
        if (cita.getEstado() == nuevo) {
            return cita;
        }
        if (cita.getEstado() == EstadoCita.COMPLETADA) {
            throw new ConflictoException("La cita ya fue atendida y no puede cambiar de estado");
        }
        if (nuevo == EstadoCita.COMPLETADA) {
            throw new ConflictoException("Para completar la cita registra la consulta del paciente");
        }
        if (nuevo.ocupaHorario() && !cita.getEstado().ocupaHorario()) {
            // Reactivar una cita cancelada: el horario debe seguir libre
            validarHorario(id, cita.getPaciente(), cita.getMedico(), cita.getFechaHora(), cita.getDuracionMinutos());
        }
        EstadoCita anterior = cita.getEstado();
        cita.setEstado(nuevo);
        Cita actualizada = repository.save(cita);
        auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.CITA, id, descripcion(actualizada),
                "Estado: " + nombreEstado(anterior) + " → " + nombreEstado(nuevo));
        return actualizada;
    }

    /** Usado por ConsultaService al atender una cita (misma transacción). */
    void marcarCompletada(Cita cita) {
        EstadoCita anterior = cita.getEstado();
        cita.setEstado(EstadoCita.COMPLETADA);
        repository.save(cita);
        auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.CITA, cita.getId(), descripcion(cita),
                "Estado: " + nombreEstado(anterior) + " → " + nombreEstado(EstadoCita.COMPLETADA));
    }

    @Transactional
    public void eliminar(Long id) {
        Cita cita = obtener(id);
        if (cita.getEstado() == EstadoCita.COMPLETADA) {
            throw new ConflictoException("Una cita atendida forma parte del historial y no se puede eliminar");
        }
        repository.delete(cita);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.CITA, id, descripcion(cita),
                cita.getMedico().nombreCompleto() + " · " + cita.getFechaHora().format(FECHA_HORA));
    }

    private static void validarNoPasada(LocalDateTime inicio) {
        if (inicio.isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw new ConflictoException("No se pueden agendar citas en el pasado");
        }
    }

    /** El médico debe estar activo y ni él ni el paciente pueden tener otra cita que se cruce. */
    private void validarHorario(Long citaId, Paciente paciente, Medico medico, LocalDateTime inicio, int duracion) {
        if (!medico.isActivo()) {
            throw new ConflictoException(medico.nombreCompleto() + " está inactivo y no puede recibir citas");
        }
        LocalDateTime fin = inicio.plusMinutes(duracion);
        LocalDateTime dia = inicio.toLocalDate().atStartOfDay();

        repository.findByMedicoIdAndFechaHoraBetween(medico.getId(), dia, dia.plusDays(1)).stream()
                .filter(c -> !Objects.equals(c.getId(), citaId) && c.getEstado().ocupaHorario())
                .filter(c -> c.seSolapaCon(inicio, fin))
                .findFirst()
                .ifPresent(c -> {
                    throw new ConflictoException(medico.nombreCompleto() + " ya tiene una cita de "
                            + rango(c) + " con " + c.getPaciente().nombreCompleto());
                });

        repository.findByPacienteIdAndFechaHoraBetween(paciente.getId(), dia, dia.plusDays(1)).stream()
                .filter(c -> !Objects.equals(c.getId(), citaId) && c.getEstado().ocupaHorario())
                .filter(c -> c.seSolapaCon(inicio, fin))
                .findFirst()
                .ifPresent(c -> {
                    throw new ConflictoException(paciente.nombreCompleto() + " ya tiene una cita de "
                            + rango(c) + " con " + c.getMedico().nombreCompleto());
                });
    }

    private static String rango(Cita c) {
        return c.getFechaHora().format(HORA) + " a " + c.getFechaHora().plusMinutes(c.getDuracionMinutos()).format(HORA);
    }

    private static String descripcion(Cita c) {
        return "Cita de " + c.getPaciente().nombreCompleto();
    }

    static String nombreEstado(EstadoCita estado) {
        return switch (estado) {
            case PROGRAMADA -> "programada";
            case CONFIRMADA -> "confirmada";
            case COMPLETADA -> "completada";
            case CANCELADA -> "cancelada";
            case NO_ASISTIO -> "sin asistencia";
        };
    }
}
