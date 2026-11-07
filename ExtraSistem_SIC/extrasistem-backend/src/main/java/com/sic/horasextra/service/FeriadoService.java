package com.sic.horasextra.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sic.horasextra.exception.ConflictoException;
import com.sic.horasextra.exception.RecursoNoEncontradoException;
import com.sic.horasextra.model.AccionAuditoria;
import com.sic.horasextra.model.Feriado;
import com.sic.horasextra.model.Modulo;
import com.sic.horasextra.repository.FeriadoRepository;

import lombok.RequiredArgsConstructor;

/** Los feriados definen el recargo de las horas que se registren en esas fechas. */
@Service
@RequiredArgsConstructor
public class FeriadoService {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final FeriadoRepository repository;
    private final AuditoriaService auditoria;

    @Transactional(readOnly = true)
    public List<Feriado> listar(Integer anio) {
        return anio == null
                ? repository.findAllByOrderByFechaAsc()
                : repository.findByFechaBetweenOrderByFechaAsc(LocalDate.of(anio, 1, 1), LocalDate.of(anio, 12, 31));
    }

    @Transactional
    public Feriado crear(Feriado f) {
        if (repository.existsByFecha(f.getFecha())) {
            throw new ConflictoException("Ya hay un feriado registrado el " + FECHA.format(f.getFecha()));
        }
        f.setId(null);
        f.setDescripcion(f.getDescripcion().trim());
        Feriado creado = repository.save(f);
        auditoria.registrar(AccionAuditoria.CREAR, Modulo.FERIADO, creado.getId(), creado.getDescripcion(),
                "Fecha: " + FECHA.format(creado.getFecha()));
        return creado;
    }

    @Transactional
    public void eliminar(Long id) {
        Feriado f = repository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el feriado con id " + id));
        repository.delete(f);
        auditoria.registrar(AccionAuditoria.ELIMINAR, Modulo.FERIADO, id, f.getDescripcion(),
                "Fecha: " + FECHA.format(f.getFecha()));
    }
}
