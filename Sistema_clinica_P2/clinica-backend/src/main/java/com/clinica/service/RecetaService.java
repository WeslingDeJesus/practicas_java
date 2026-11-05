package com.clinica.service;

import static com.clinica.service.Cambios.limpio;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.dto.RecetaRequest;
import com.clinica.exception.ConflictoException;
import com.clinica.exception.RecursoNoEncontradoException;
import com.clinica.model.AccionAuditoria;
import com.clinica.model.Consulta;
import com.clinica.model.MedicamentoRecetado;
import com.clinica.model.Medico;
import com.clinica.model.Modulo;
import com.clinica.model.Paciente;
import com.clinica.model.Receta;
import com.clinica.repository.RecetaRepository;

import lombok.RequiredArgsConstructor;

/** Una receta emitida es un documento: no se edita, se anula (elimina) y se emite otra. */
@Service
@RequiredArgsConstructor
public class RecetaService {

    private final RecetaRepository repository;
    private final PacienteService pacienteService;
    private final MedicoService medicoService;
    private final ConsultaService consultaService;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Receta> listar(String q) {
        if (q == null || q.isBlank()) {
            return repository.findTop200ByOrderByFechaDesc();
        }
        return repository.buscar(q.trim());
    }

    @Transactional(readOnly = true)
    public Receta obtener(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la receta con id " + id));
    }

    @Transactional
    public Receta crear(RecetaRequest req) {
        Paciente paciente = pacienteService.obtener(req.pacienteId());
        Medico medico = medicoService.obtener(req.medicoId());
        if (!medico.isActivo()) {
            throw new ConflictoException(medico.nombreCompleto() + " está inactivo y no puede emitir recetas");
        }

        String diagnostico = limpio(req.diagnostico());
        if (req.consultaId() != null) {
            Consulta consulta = consultaService.obtener(req.consultaId());
            if (!consulta.getPaciente().getId().equals(paciente.getId())) {
                throw new ConflictoException("La consulta seleccionada pertenece a otro paciente");
            }
            if (diagnostico == null) {
                diagnostico = consulta.getDiagnostico();
            }
        }

        List<MedicamentoRecetado> medicamentos = new ArrayList<>();
        for (MedicamentoRecetado m : req.medicamentos()) {
            medicamentos.add(MedicamentoRecetado.builder()
                    .medicamento(limpio(m.getMedicamento()))
                    .dosis(limpio(m.getDosis()))
                    .frecuencia(limpio(m.getFrecuencia()))
                    .duracion(limpio(m.getDuracion()))
                    .cantidad(limpio(m.getCantidad()))
                    .indicaciones(limpio(m.getIndicaciones()))
                    .build());
        }

        Receta receta = repository.save(Receta.builder()
                .paciente(paciente)
                .medico(medico)
                .consultaId(req.consultaId())
                .diagnostico(diagnostico)
                .indicaciones(limpio(req.indicaciones()))
                .medicamentos(medicamentos)
                .build());
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.RECETA, receta.getId(),
                "Receta de " + paciente.nombreCompleto(), resumen(receta));
        return receta;
    }

    @Transactional
    public void eliminar(Long id) {
        Receta receta = obtener(id);
        repository.delete(receta);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.RECETA, id,
                "Receta de " + receta.getPaciente().nombreCompleto(), resumen(receta));
    }

    private static String resumen(Receta r) {
        return r.getMedico().nombreCompleto() + "\n" + r.getMedicamentos().stream()
                .map(m -> m.getMedicamento() + " " + m.getDosis())
                .collect(Collectors.joining(", "));
    }
}
