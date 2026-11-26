package com.sige.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.sige.comun.datos.Procedimientos;
import com.sige.comun.datos.Valores;

/**
 * Si no existe ningún usuario (por ejemplo con sige.db.datos-demo=false) crea "admin" / "admin1234",
 * marcado para cambiar la contraseña en el primer inicio de sesión.
 */
@Component
public class AdminInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);

    private final Procedimientos sp;
    private final PasswordEncoder encoder;

    public AdminInicial(Procedimientos sp, PasswordEncoder encoder) {
        this.sp = sp;
        this.encoder = encoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        long total = sp.uno("sp_usuario_resumen").map(r -> Valores.numero(r, "total")).orElse(0L);
        if (total == 0) {
            sp.ejecutar("sp_usuario_crear", "admin", encoder.encode("admin1234"), "Administrador", null, "ADMIN", null, 1);
            log.warn("No había usuarios: se creó 'admin' con contraseña 'admin1234' (deberá cambiarla al entrar)");
        }
    }
}
