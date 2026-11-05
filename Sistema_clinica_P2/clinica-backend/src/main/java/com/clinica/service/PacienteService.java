package com.clinica.service;

import static com.clinica.service.Cambios.limpio;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinica.dto.HistorialPaciente;
import com.clinica.exception.ConflictoException;
import com.clinica.exception.RecursoNoEncontradoException;
import com.clinica.model.AccionAuditoria;
import com.clinica.model.Modulo;
import com.clinica.model.Paciente;
import com.clinica.repository.CitaRepository;
import com.clinica.repository.ConsultaRepository;
import com.clinica.repository.PacienteRepository;
import com.clinica.repository.RecetaRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PacienteService {

    private final PacienteRepository repository;
    private final CitaRepository citaRepository;
    private final ConsultaRepository consultaRepository;
    private final RecetaRepository recetaRepository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Paciente> listar(String q) {
        if (q == null || q.isBlank()) {
            return repository.findAllByOrderByIdDesc();
        }
        return repository.buscar(q.trim());
    }

    @Transactional(readOnly = true)
    public Paciente obtener(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el paciente con id " + id));
    }

    /** Expediente: datos del paciente + consultas, recetas y citas (más recientes primero). */
    @Transactional(readOnly = true)
    public HistorialPaciente historial(Long id) {
        Paciente paciente = obtener(id);
        return new HistorialPaciente(
                paciente,
                consultaRepository.findByPacienteIdOrderByFechaDesc(id),
                recetaRepository.findByPacienteIdOrderByFechaDesc(id),
                citaRepository.findByPacienteIdOrderByFechaHoraDesc(id));
    }

    @Transactional
    public Paciente crear(Paciente paciente) {
        normalizar(paciente);
        if (repository.existsByCedulaIgnoreCase(paciente.getCedula())) {
            throw new ConflictoException("Ya existe un paciente con la cédula " + paciente.getCedula());
        }
        paciente.setId(null);
        paciente.setFechaRegistro(null);
        Paciente creado = repository.save(paciente);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.PACIENTE, creado.getId(), creado.nombreCompleto(),
                "Cédula: " + creado.getCedula());
        return creado;
    }

    @Transactional
    public Paciente actualizar(Long id, Paciente datos) {
        Paciente p = obtener(id);
        normalizar(datos);
        if (repository.existsByCedulaIgnoreCaseAndIdNot(datos.getCedula(), id)) {
            throw new ConflictoException("Ya existe otro paciente con la cédula " + datos.getCedula());
        }
        Cambios cambios = new Cambios()
                .campo("Cédula", p.getCedula(), datos.getCedula())
                .campo("Nombre", p.getNombre(), datos.getNombre())
                .campo("Apellido", p.getApellido(), datos.getApellido())
                .campo("Nacimiento", p.getFechaNacimiento(), datos.getFechaNacimiento())
                .campo("Sexo", p.getSexo(), datos.getSexo())
                .campo("Teléfono", p.getTelefono(), datos.getTelefono())
                .campo("Email", p.getEmail(), datos.getEmail())
                .campo("Dirección", p.getDireccion(), datos.getDireccion())
                .campo("Tipo de sangre", p.getTipoSangre(), datos.getTipoSangre())
                .campo("Alergias", p.getAlergias(), datos.getAlergias())
                .campo("Antecedentes", p.getAntecedentes(), datos.getAntecedentes())
                .campo("Seguro", p.getSeguroMedico(), datos.getSeguroMedico())
                .campo("Nº afiliado", p.getNumeroAfiliado(), datos.getNumeroAfiliado());

        p.setCedula(datos.getCedula());
        p.setNombre(datos.getNombre());
        p.setApellido(datos.getApellido());
        p.setFechaNacimiento(datos.getFechaNacimiento());
        p.setSexo(datos.getSexo());
        p.setTelefono(datos.getTelefono());
        p.setEmail(datos.getEmail());
        p.setDireccion(datos.getDireccion());
        p.setTipoSangre(datos.getTipoSangre());
        p.setAlergias(datos.getAlergias());
        p.setAntecedentes(datos.getAntecedentes());
        p.setSeguroMedico(datos.getSeguroMedico());
        p.setNumeroAfiliado(datos.getNumeroAfiliado());
        Paciente actualizado = repository.save(p);

        if (!cambios.vacio()) {
            auditoria.registrar(AccionAuditoria.ACTUALIZAR, Modulo.PACIENTE, id, actualizado.nombreCompleto(),
                    cambios.texto());
        }
        return actualizado;
    }

    /** Solo se puede eliminar un paciente sin historial: el expediente clínico debe conservarse. */
    @Transactional
    public void eliminar(Long id) {
        Paciente paciente = obtener(id);
        if (citaRepository.existsByPacienteId(id) || consultaRepository.existsByPacienteId(id)
                || recetaRepository.existsByPacienteId(id)) {
            throw new ConflictoException(
                    "No se puede eliminar a " + paciente.nombreCompleto() + ": tiene citas o historial clínico registrado");
        }
        repository.delete(paciente);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.PACIENTE, id, paciente.nombreCompleto(),
                "Cédula: " + paciente.getCedula());
    }

    private static void normalizar(Paciente p) {
        p.setCedula(limpio(p.getCedula()));
        p.setNombre(limpio(p.getNombre()));
        p.setApellido(limpio(p.getApellido()));
        p.setTelefono(limpio(p.getTelefono()));
        p.setEmail(limpio(p.getEmail()));
        p.setDireccion(limpio(p.getDireccion()));
        p.setTipoSangre(limpio(p.getTipoSangre()));
        p.setAlergias(limpio(p.getAlergias()));
        p.setAntecedentes(limpio(p.getAntecedentes()));
        p.setSeguroMedico(limpio(p.getSeguroMedico()));
        p.setNumeroAfiliado(limpio(p.getNumeroAfiliado()));
    }
}
