package com.sic.horasextra.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Sesion;

public interface SesionRepository extends JpaRepository<Sesion, Long> {

    Optional<Sesion> findByTokenHash(String tokenHash);

    void deleteByUsuarioId(Long usuarioId);

    void deleteByExpiraBefore(LocalDateTime fecha);
}
