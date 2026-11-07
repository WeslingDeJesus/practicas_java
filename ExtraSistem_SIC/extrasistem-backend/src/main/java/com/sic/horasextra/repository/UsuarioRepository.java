package com.sic.horasextra.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sic.horasextra.model.Rol;
import com.sic.horasextra.model.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByUsuarioIgnoreCase(String usuario);

    boolean existsByUsuarioIgnoreCase(String usuario);

    boolean existsByUsuarioIgnoreCaseAndIdNot(String usuario, Long id);

    boolean existsByEmpleadoId(Long empleadoId);

    boolean existsByEmpleadoIdAndIdNot(Long empleadoId, Long id);

    List<Usuario> findAllByOrderByNombreAsc();

    long countByRolAndActivoTrue(Rol rol);
}
