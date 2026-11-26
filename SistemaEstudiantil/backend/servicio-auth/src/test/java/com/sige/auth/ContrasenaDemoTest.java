package com.sige.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.sige.comun.seguridad.Claves;

class ContrasenaDemoTest {

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Test
    void elHashDeLosUsuariosDemoCorrespondeADemo1234() throws IOException {
        String script;
        try (var in = getClass().getResourceAsStream("/db/03_datos_demo.sql")) {
            script = new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
        Matcher m = Pattern.compile("DEFAULT '(\\$2[aby]\\$\\d{2}\\$[./A-Za-z0-9]{53})'").matcher(script);
        assertThat(m.find()).as("hash BCrypt en el script de datos demo").isTrue();
        assertThat(encoder.matches("demo1234", m.group(1))).isTrue();
        assertThat(encoder.matches("otra-clave", m.group(1))).isFalse();
    }

    @Test
    void lasContrasenasTemporalesCumplenLaPolitica() {
        for (int i = 0; i < 200; i++) {
            String clave = Claves.temporal();
            assertThat(clave).hasSize(10).matches(".*[A-Za-z].*").matches(".*\\d.*").doesNotContain("0", "O", "1", "l");
        }
    }
}
