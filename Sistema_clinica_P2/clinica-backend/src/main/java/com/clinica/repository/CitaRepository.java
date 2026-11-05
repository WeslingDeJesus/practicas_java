package com.clinica.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinica.model.Cita;

public interface CitaRepository extends JpaRepository<Cita, Long> {

    List<Cita> findByFechaHoraBetweenOrderByFechaHoraAsc(LocalDateTime desde, LocalDateTime hasta);

    List<Cita> findByMedicoIdAndFechaHoraBetween(Long medicoId, LocalDateTime desde, LocalDateTime hasta);

    List<Cita> findByPacienteIdAndFechaHoraBetween(Long pacienteId, LocalDateTime desde, LocalDateTime hasta);

    List<Cita> findByPacienteIdOrderByFechaHoraDesc(Long pacienteId);

    boolean existsByPacienteId(Long pacienteId);

    boolean existsByMedicoId(Long medicoId);
}
