package com.clinica.service;

import static com.clinica.service.Cambios.limpio;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.dto.ConsultaRequest;
import com.clinica.exception.ConflictoException;
import com.clinica.exception.RecursoNoEncontradoException;
import com.clinica.model.AccionAuditoria;
import com.clinica.model.Cita;
import com.clinica.model.Consulta;
import com.clinica.model.EstadoCita;
import com.clinica.model.Medico;
import com.clinica.model.Modulo;
import com.clinica.model.Paciente;
import com.clinica.repository.ConsultaRepository;

import lombok.RequiredArgsConstructor;

/**
 * Consultas = historial clínico. No se eliminan (el expediente médico debe conservarse),
 * pero se pueden corregir y cada corrección queda en la auditoría.
 */
@Service
@RequiredArgsConstructor
public class ConsultaService {

    private final ConsultaRepository repository;
    private final PacienteService pacienteService;
    private final MedicoService medicoService;
    private final CitaService citaService;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Consulta> listar(String q) {
        if (q == null || q.isBlank()) {
            return repository.findTop200ByOrderByFechaDesc();
        }
        return repository.buscar(q.trim());
    }

    @Transactional(readOnly = true)
    public Consulta obtener(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la consulta con id " + id));
    }

    @Transactional
    public Consulta crear(ConsultaRequest req) {
        Paciente paciente = pacienteService.obtener(req.pacienteId());
        Medico medico = medicoService.obtener(req.medicoId());

        Cita cita = null;
        if (req.citaId() != null) {
            cita = citaService.obtener(req.citaId());
            if (!cita.getPaciente().getId().equals(paciente.getId())) {
                throw new ConflictoException("La cita seleccionada pertenece a otro paciente");
            }
            if (cita.getEstado() == EstadoCita.CANCELADA || cita.getEstado() == EstadoCita.NO_ASISTIO) {
                throw new ConflictoException("No se puede atender una cita " + CitaService.nombreEstado(cita.getEstado()));
            }
            if (repository.existsByCitaId(cita.getId())) {
                throw new ConflictoException("Esta cita ya tiene una consulta registrada");
            }
        }

        Consulta consulta = new Consulta();
        consulta.setPaciente(paciente);
        consulta.setMedico(medico);
        consulta.setCitaId(cita == null ? null : cita.getId());
        copiar(req, consulta);
        Consulta creada = repository.save(consulta);

        if (cita != null) {
            citaService.marcarCompletada(cita);
        }
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.CONSULTA, creada.getId(),
                "Consulta de " + paciente.nombreCompleto(),
                medico.nombreCompleto() + "\nDiagnóstico: " + creada.getDiagnostico());
        return creada;
    }

    @Transactional
    public Consulta actualizar(Long id, ConsultaRequest req) {
        Consulta c = obtener(id);
        if (!c.getPaciente().getId().equals(req.pacienteId())) {
            throw new ConflictoException("No se puede cambiar el paciente de una consulta");
        }
        Medico medico = medicoService.obtener(req.medicoId());

        Cambios cambios = new Cambios()
                .campo("Médico", c.getMedico().nombreCompleto(), medico.nombreCompleto())
                .campo("Motivo", c.getMotivo(), req.motivo())
                .campo("Síntomas", c.getSintomas(), req.sintomas())
                .campo("Examen físico", c.getExamenFisico(), req.examenFisico())
                .campo("Diagnóstico", c.getDiagnostico(), req.diagnostico())
                .campo("Tratamiento", c.getTratamiento(), req.tratamiento())
                .campo("Observaciones", c.getObservaciones(), req.observaciones())
                .campo("Presión", c.getPresionArterial(), req.presionArterial())
                .campo("Temperatura", c.getTemperatura(), req.temperatura())
                .campo("Frecuencia cardíaca", c.getFrecuenciaCardiaca(), req.frecuenciaCardiaca())
                .campo("Peso", c.getPesoKg(), req.pesoKg())
                .campo("Altura", c.getAlturaCm(), req.alturaCm());

        c.setMedico(medico);
        copiar(req, c);
        Consulta actualizada = repository.save(c);

        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.CONSULTA, id,
                    "Consulta de " + c.getPaciente().nombreCompleto(), cambios.texto());
        }
        return actualizada;
    }

    private static void copiar(ConsultaRequest req, Consulta c) {
        c.setMotivo(limpio(req.motivo()));
        c.setSintomas(limpio(req.sintomas()));
        c.setExamenFisico(limpio(req.examenFisico()));
        c.setDiagnostico(limpio(req.diagnostico()));
        c.setTratamiento(limpio(req.tratamiento()));
        c.setObservaciones(limpio(req.observaciones()));
        c.setPresionArterial(limpio(req.presionArterial()));
        c.setTemperatura(req.temperatura());
        c.setFrecuenciaCardiaca(req.frecuenciaCardiaca());
        c.setPesoKg(req.pesoKg());
        c.setAlturaCm(req.alturaCm());
    }
}
