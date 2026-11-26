package com.sige.comun.datos;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.Test;

class InicializadorBaseDatosTest {

    @Test
    void separaSentenciasPorPuntoYComaIgnorandoComentarios() {
        List<String> s = InicializadorBaseDatos.dividir("""
                -- Tablas;
                CREATE TABLE a (id INT);

                CREATE TABLE b (
                    id INT
                );
                """);
        assertThat(s).containsExactly("CREATE TABLE a (id INT)", "CREATE TABLE b (\n    id INT\n)");
    }

    @Test
    void respetaDelimiterEnProcedimientos() {
        List<String> s = InicializadorBaseDatos.dividir("""
                DELIMITER $$
                DROP PROCEDURE IF EXISTS sp_x $$
                CREATE PROCEDURE sp_x()
                BEGIN
                    SELECT 1;
                    SELECT 2;
                END $$
                DELIMITER ;
                CALL sp_x();
                """);
        assertThat(s).hasSize(3);
        assertThat(s.get(0)).isEqualTo("DROP PROCEDURE IF EXISTS sp_x");
        assertThat(s.get(1)).startsWith("CREATE PROCEDURE sp_x()").contains("SELECT 1;").endsWith("END");
        assertThat(s.get(2)).isEqualTo("CALL sp_x()");
    }

    @Test
    void unScriptCompletoSeDivideSinDejarDirectivas() throws IOException {
        // Usa el script real de un servicio para detectar delimitadores olvidados
        try (var in = getClass().getResourceAsStream("/script-ejemplo.sql")) {
            String contenido = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            List<String> s = InicializadorBaseDatos.dividir(contenido);
            assertThat(s).allSatisfy(sentencia -> assertThat(sentencia).doesNotContain("DELIMITER"));
            assertThat(s).anySatisfy(sentencia -> assertThat(sentencia).startsWith("CREATE PROCEDURE sp_prueba"));
        }
    }
}
