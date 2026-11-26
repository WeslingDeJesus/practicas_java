package com.sige.comun.datos;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

/**
 * Ejecuta al arrancar los scripts classpath:db/*.sql de cada microservicio, en orden alfabético:
 * <ol>
 * <li>01_esquema.sql — tablas (CREATE TABLE IF NOT EXISTS)</li>
 * <li>02_procedimientos.sql — procedimientos almacenados (DROP + CREATE: siempre quedan actualizados)</li>
 * <li>03_datos_demo.sql — datos de ejemplo, solo si la base está vacía y sige.db.datos-demo=true</li>
 * </ol>
 * Entiende la directiva {@code DELIMITER} igual que el cliente mysql, así que los mismos archivos
 * se pueden ejecutar a mano en MySQL Workbench o phpMyAdmin.
 */
@Component
public class InicializadorBaseDatos implements InitializingBean {

    private static final Logger log = LoggerFactory.getLogger(InicializadorBaseDatos.class);

    private final DataSource dataSource;
    private final BaseDatosProperties propiedades;

    public InicializadorBaseDatos(DataSource dataSource, BaseDatosProperties propiedades) {
        this.dataSource = dataSource;
        this.propiedades = propiedades;
    }

    @Override
    public void afterPropertiesSet() throws IOException, SQLException {
        if (!propiedades.inicializar()) {
            return;
        }
        Resource[] scripts = new PathMatchingResourcePatternResolver().getResources("classpath*:db/*.sql");
        Arrays.sort(scripts, Comparator.comparing(r -> Objects.requireNonNullElse(r.getFilename(), "")));
        try (Connection conexion = dataSource.getConnection()) {
            for (Resource script : scripts) {
                String nombre = script.getFilename();
                if (nombre != null && nombre.contains("demo") && !propiedades.datosDemo()) {
                    continue;
                }
                int sentencias = ejecutar(conexion, script.getContentAsString(StandardCharsets.UTF_8), nombre);
                log.info("Script {} aplicado ({} sentencias)", nombre, sentencias);
            }
        }
    }

    private int ejecutar(Connection conexion, String contenido, String archivo) throws SQLException {
        List<String> sentencias = dividir(contenido);
        for (String sentencia : sentencias) {
            try (Statement st = conexion.createStatement()) {
                st.execute(sentencia);
            } catch (SQLException e) {
                String inicio = sentencia.length() > 160 ? sentencia.substring(0, 160) + "…" : sentencia;
                throw new SQLException("Error en " + archivo + ": " + e.getMessage() + "\n" + inicio, e);
            }
        }
        return sentencias.size();
    }

    /**
     * Separa un script en sentencias igual que el cliente mysql: por ";" o por el delimitador que
     * fije la directiva DELIMITER (necesaria para los cuerpos de procedimientos, que contienen ";").
     */
    static List<String> dividir(String contenido) {
        List<String> sentencias = new ArrayList<>();
        String delimitador = ";";
        StringBuilder actual = new StringBuilder();
        for (String linea : contenido.split("\\R")) {
            String limpia = linea.strip();
            if (limpia.regionMatches(true, 0, "DELIMITER ", 0, 10)) {
                delimitador = limpia.substring(10).strip();
                continue;
            }
            actual.append(linea).append('\n');
            if (limpia.startsWith("--") || !limpia.endsWith(delimitador)) {
                continue;
            }
            String sentencia = actual.toString().strip();
            sentencia = sentencia.substring(0, sentencia.length() - delimitador.length()).strip();
            actual.setLength(0);
            if (!soloComentarios(sentencia)) {
                sentencias.add(sinComentariosIniciales(sentencia));
            }
        }
        return sentencias;
    }

    /** Quita las líneas de comentario que preceden a la sentencia (los comentarios internos se conservan). */
    private static String sinComentariosIniciales(String sentencia) {
        List<String> lineas = sentencia.lines().toList();
        int i = 0;
        while (i < lineas.size() && (lineas.get(i).isBlank() || lineas.get(i).strip().startsWith("--"))) {
            i++;
        }
        return String.join("\n", lineas.subList(i, lineas.size())).strip();
    }

    private static boolean soloComentarios(String sentencia) {
        return sentencia.lines().map(String::strip).allMatch(l -> l.isEmpty() || l.startsWith("--"));
    }
}
