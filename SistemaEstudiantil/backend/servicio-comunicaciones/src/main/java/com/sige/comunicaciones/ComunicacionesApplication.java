package com.sige.comunicaciones;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Microservicio de comunicaciones institucionales — puerto 9004. */
@SpringBootApplication(scanBasePackages = "com.sige")
public class ComunicacionesApplication {

    public static void main(String[] args) {
        SpringApplication.run(ComunicacionesApplication.class, args);
    }

    public record AnuncioSolicitud(
            @NotBlank(message = "El título es obligatorio") @Size(max = 160) String titulo,
            @NotBlank(message = "Escribe el contenido") String contenido,
            @Pattern(regexp = "GENERAL|ACADEMICO|ADMINISTRATIVO|FINANCIERO|EVENTO|URGENTE", message = "Categoría no válida") String categoria,
            @Pattern(regexp = "TODOS|ESTUDIANTES|DOCENTES", message = "Audiencia no válida") String audiencia,
            Long recintoId,
            Boolean fijado,
            LocalDate publicadoDesde,
            LocalDate publicadoHasta) {
    }

    public record EventoSolicitud(
            @NotBlank(message = "El título es obligatorio") @Size(max = 160) String titulo,
            String descripcion,
            @NotNull(message = "Elige el tipo")
            @Pattern(regexp = "INSCRIPCION|CLASES|EXAMENES|RETIRO|FERIADO|PAGOS|GRADUACION|ACTIVIDAD", message = "Tipo no válido") String tipo,
            @NotNull(message = "Indica la fecha") LocalDate fechaInicio,
            LocalDate fechaFin,
            @Size(max = 10) String periodoCodigo,
            Long recintoId) {
    }

    public record TramiteSolicitud(
            @NotBlank(message = "El código es obligatorio") @Size(max = 12) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 150) String nombre,
            @NotNull(message = "Elige la categoría")
            @Pattern(regexp = "REGISTRO|ACADEMICO|FINANZAS|BIENESTAR|GRADUACION|TECNOLOGIA", message = "Categoría no válida") String categoria,
            @NotBlank(message = "Describe el trámite") String descripcion,
            String requisitos,
            String pasos,
            @DecimalMin(value = "0", message = "No puede ser negativo") BigDecimal costo,
            @Size(max = 80) String duracion,
            @Size(max = 120) String departamento,
            @Pattern(regexp = "PRESENCIAL|EN_LINEA|MIXTA", message = "Modalidad no válida") String modalidad,
            Boolean activo) {
    }

    public record PreguntaSolicitud(
            @NotBlank(message = "La categoría es obligatoria") @Size(max = 60) String categoria,
            @NotBlank(message = "Escribe la pregunta") @Size(max = 300) String pregunta,
            @NotBlank(message = "Escribe la respuesta") String respuesta,
            Integer orden,
            Boolean activa) {
    }
}
