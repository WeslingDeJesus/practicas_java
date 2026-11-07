package com.sic.horasextra.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Aprobacion;

public interface AprobacionRepository extends JpaRepository<Aprobacion, Long> {

    List<Aprobacion> findByHoraExtraIdOrderByFechaAscIdAsc(Long horaExtraId);
}
