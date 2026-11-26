package com.sige.comun.datos;

import java.math.BigInteger;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Time;
import java.sql.Timestamp;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import com.sige.comun.error.ApiException;

/**
 * Único punto de acceso a la base de datos: todas las operaciones son llamadas a
 * procedimientos almacenados ({@code CALL sp_nombre(?, ?, ...)}).
 * <p>
 * Las filas se devuelven como mapas con el nombre de columna que define el procedimiento
 * (los procedimientos usan alias en camelCase, listos para el JSON del frontend).
 * Las fechas y horas se convierten a java.time para que se serialicen como "2026-11-26" y "08:00:00".
 */
@Component
public class Procedimientos {

    private static final Pattern NOMBRE_VALIDO = Pattern.compile("[a-z][a-z0-9_]*");

    private final JdbcTemplate jdbc;

    public Procedimientos(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Ejecuta un procedimiento que devuelve un conjunto de filas. */
    public List<Map<String, Object>> lista(String procedimiento, Object... parametros) {
        return jdbc.query(llamada(procedimiento, parametros.length), FILA, parametros);
    }

    /** Primera fila del resultado (vacío si el procedimiento no devolvió filas). */
    public Optional<Map<String, Object>> uno(String procedimiento, Object... parametros) {
        return lista(procedimiento, parametros).stream().findFirst();
    }

    /** Primera fila o 404 con el mensaje indicado. */
    public Map<String, Object> obtener(String mensajeNoEncontrado, String procedimiento, Object... parametros) {
        return uno(procedimiento, parametros).orElseThrow(() -> ApiException.noEncontrado(mensajeNoEncontrado));
    }

    /** Ejecuta un procedimiento sin resultado (eliminar, cambiar estado...). */
    public void ejecutar(String procedimiento, Object... parametros) {
        jdbc.update(llamada(procedimiento, parametros.length), parametros);
    }

    private static String llamada(String procedimiento, int parametros) {
        if (!NOMBRE_VALIDO.matcher(procedimiento).matches()) {
            throw new IllegalArgumentException("Nombre de procedimiento no válido: " + procedimiento);
        }
        StringBuilder sql = new StringBuilder("CALL ").append(procedimiento).append('(');
        for (int i = 0; i < parametros; i++) {
            sql.append(i == 0 ? "?" : ", ?");
        }
        return sql.append(')').toString();
    }

    private static final RowMapper<Map<String, Object>> FILA = (ResultSet rs, int n) -> {
        ResultSetMetaData meta = rs.getMetaData();
        Map<String, Object> fila = new LinkedHashMap<>();
        for (int i = 1; i <= meta.getColumnCount(); i++) {
            fila.put(meta.getColumnLabel(i), convertir(rs.getObject(i)));
        }
        return fila;
    };

    private static Object convertir(Object valor) throws SQLException {
        if (valor instanceof java.sql.Date d) {
            return d.toLocalDate();
        }
        if (valor instanceof Time t) {
            return t.toLocalTime();
        }
        if (valor instanceof Timestamp ts) {
            return ts.toLocalDateTime();
        }
        if (valor instanceof BigInteger b) {
            return b.longValue();
        }
        return valor;
    }
}
