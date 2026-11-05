package com.clinica.service;

import static com.clinica.service.Cambios.limpio;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.exception.ConflictoException;
import com.clinica.exception.RecursoNoEncontradoException;
import com.clinica.model.AccionAuditoria;
import com.clinica.model.Medico;
import com.clinica.model.Modulo;
import com.clinica.repository.CitaRepository;
import com.clinica.repository.ConsultaRepository;
import com.clinica.repository.MedicoRepository;
import com.clinica.repository.RecetaRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MedicoService {

    private final MedicoRepository repository;
    private final CitaRepository citaRepository;
    private final ConsultaRepository consultaRepository;
    private final RecetaRepository recetaRepository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Medico> listar(String q, boolean soloActivos) {
        List<Medico> medicos = q == null || q.isBlank()
                ? repository.findAllByOrderByApellidoAscNombreAsc()
                : repository.buscar(q.trim());
        return soloActivos ? medicos.stream().filter(Medico::isActivo).toList() : medicos;
    }

    @Transactional(readOnly = true)
    public Medico obtener(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el médico con id " + id));
    }

    @Transactional
    public Medico crear(Medico medico) {
        normalizar(medico);
        if (repository.existsByExequaturIgnoreCase(medico.getExequatur())) {
            throw new ConflictoException("Ya existe un médico con el exequátur " + medico.getExequatur());
        }
        medico.setId(null);
        Medico creado = repository.save(medico);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.MEDICO, creado.getId(), creado.nombreCompleto(),
                "Especialidad: " + creado.getEspecialidad());
        return creado;
    }

    @Transactional
    public Medico actualizar(Long id, Medico datos) {
        Medico m = obtener(id);
        normalizar(datos);
        if (repository.existsByExequaturIgnoreCaseAndIdNot(datos.getExequatur(), id)) {
            throw new ConflictoException("Ya existe otro médico con el exequátur " + datos.getExequatur());
        }
        Cambios cambios = new Cambios()
                .campo("Nombre", m.getNombre(), datos.getNombre())
                .campo("Apellido", m.getApellido(), datos.getApellido())
                .campo("Especialidad", m.getEspecialidad(), datos.getEspecialidad())
                .campo("Exequátur", m.getExequatur(), datos.getExequatur())
                .campo("Teléfono", m.getTelefono(), datos.getTelefono())
                .campo("Email", m.getEmail(), datos.getEmail())
                .campo("Consultorio", m.getConsultorio(), datos.getConsultorio())
                .campo("Horario", m.getHorario(), datos.getHorario())
                .campo("Estado", m.isActivo() ? "Activo" : "Inactivo", datos.isActivo() ? "Activo" : "Inactivo");

        m.setNombre(datos.getNombre());
        m.setApellido(datos.getApellido());
        m.setEspecialidad(datos.getEspecialidad());
        m.setExequatur(datos.getExequatur());
        m.setTelefono(datos.getTelefono());
        m.setEmail(datos.getEmail());
        m.setConsultorio(datos.getConsultorio());
        m.setHorario(datos.getHorario());
        m.setActivo(datos.isActivo());
        Medico actualizado = repository.save(m);

        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.MEDICO, id, actualizado.nombreCompleto(),
                    cambios.texto());
        }
        return actualizado;
    }

    /** Un médico con actividad registrada no se borra: se marca como inactivo. */
    @Transactional
    public void eliminar(Long id) {
        Medico medico = obtener(id);
        if (citaRepository.existsByMedicoId(id) || consultaRepository.existsByMedicoId(id)
                || recetaRepository.existsByMedicoId(id)) {
            throw new ConflictoException(medico.nombreCompleto()
                    + " tiene citas o consultas registradas. Márcalo como inactivo en lugar de eliminarlo");
        }
        repository.delete(medico);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.MEDICO, id, medico.nombreCompleto(),
                "Especialidad: " + medico.getEspecialidad());
    }

    private static void normalizar(Medico m) {
        m.setNombre(limpio(m.getNombre()));
        m.setApellido(limpio(m.getApellido()));
        m.setEspecialidad(limpio(m.getEspecialidad()));
        m.setExequatur(limpio(m.getExequatur()));
        m.setTelefono(limpio(m.getTelefono()));
        m.setEmail(limpio(m.getEmail()));
        m.setConsultorio(limpio(m.getConsultorio()));
        m.setHorario(limpio(m.getHorario()));
    }
}
