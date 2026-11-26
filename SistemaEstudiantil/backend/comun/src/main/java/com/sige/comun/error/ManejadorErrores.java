package com.sige.comun.error;

import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Respuesta de error uniforme: { status, mensaje, errores? }.
 * <p>
 * Los procedimientos almacenados señalan reglas de negocio con
 * {@code SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5xxx, MESSAGE_TEXT = '...'}:
 * 5400 → 400, 5403 → 403, 5404 → 404, 5409 → 409. El mensaje llega tal cual al usuario.
 */
@RestControllerAdvice
public class ManejadorErrores {

    private static final Logger log = LoggerFactory.getLogger(ManejadorErrores.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> api(ApiException ex) {
        return error(ex.getStatus(), ex.getMessage(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> validacion(MethodArgumentNotValidException ex) {
        Map<String, String> campos = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(fe -> campos.putIfAbsent(fe.getField(), fe.getDefaultMessage()));
        return error(HttpStatus.BAD_REQUEST, "Revisa los datos del formulario", campos);
    }

    @ExceptionHandler({ HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class })
    public ResponseEntity<Map<String, Object>> formatoInvalido(Exception ex) {
        log.warn("Solicitud con formato no válido: {}", ex.getMessage());
        return error(HttpStatus.BAD_REQUEST, "La solicitud tiene datos con formato no válido", null);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> rutaInexistente(NoResourceFoundException ex) {
        return error(HttpStatus.NOT_FOUND, "La ruta solicitada no existe", null);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Map<String, Object>> metodo(HttpRequestMethodNotSupportedException ex) {
        return error(HttpStatus.METHOD_NOT_ALLOWED, "Método no permitido en esta ruta", null);
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, Object>> baseDatos(DataAccessException ex) {
        SQLException sql = buscarSql(ex);
        if (sql != null) {
            String texto = sql.getMessage();
            switch (sql.getErrorCode()) {
                case 5400: return error(HttpStatus.BAD_REQUEST, texto, null);
                case 5403: return error(HttpStatus.FORBIDDEN, texto, null);
                case 5404: return error(HttpStatus.NOT_FOUND, texto, null);
                case 5409: return error(HttpStatus.CONFLICT, texto, null);
                case 1062: return error(HttpStatus.CONFLICT, "Ya existe un registro con ese valor: " + valorDuplicado(texto), null);
                case 1451: return error(HttpStatus.CONFLICT, "No se puede eliminar porque tiene registros relacionados", null);
                case 1452: return error(HttpStatus.BAD_REQUEST, "Uno de los registros relacionados no existe", null);
                case 1406: return error(HttpStatus.BAD_REQUEST, "Uno de los textos es demasiado largo", null);
                default: break;
            }
        }
        log.error("Error de base de datos", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Error al consultar la base de datos", null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> inesperado(Exception ex) {
        log.error("Error inesperado", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Ocurrió un error inesperado", null);
    }

    private static SQLException buscarSql(Throwable t) {
        while (t != null) {
            if (t instanceof SQLException s) {
                return s;
            }
            t = t.getCause();
        }
        return null;
    }

    /** "Duplicate entry '2024-0101' for key ..." → '2024-0101' */
    private static String valorDuplicado(String mensaje) {
        int i = mensaje.indexOf('\'');
        int j = i < 0 ? -1 : mensaje.indexOf('\'', i + 1);
        return i >= 0 && j > i ? mensaje.substring(i, j + 1) : "duplicado";
    }

    public static ResponseEntity<Map<String, Object>> error(HttpStatus status, String mensaje, Map<String, String> campos) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("mensaje", mensaje);
        if (campos != null) {
            body.put("errores", campos);
        }
        return ResponseEntity.status(status).body(body);
    }
}
