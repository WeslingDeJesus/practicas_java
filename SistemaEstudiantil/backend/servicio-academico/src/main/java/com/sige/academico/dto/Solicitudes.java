package com.sige.academico.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Cuerpos de las peticiones del servicio académico (validados con Bean Validation). */
public final class Solicitudes {

    private static final String CEDULA = "^$|^\\d{3}-\\d{7}-\\d$";
    private static final String MENSAJE_CEDULA = "Formato 000-0000000-0";

    private Solicitudes() {
    }

    public record Carrera(
            @NotBlank(message = "El código es obligatorio") @Size(max = 10) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
            @NotBlank(message = "La facultad es obligatoria") @Size(max = 120) String facultad,
            @Size(max = 150) String titulo,
            @Min(value = 0, message = "No puede ser negativo") Integer creditosTotales,
            @Min(value = 1, message = "Mínimo 1") @Max(value = 30, message = "Máximo 30") Integer duracionPeriodos,
            String descripcion,
            Boolean activa) {
    }

    public record Materia(
            @NotBlank(message = "El código es obligatorio") @Size(max = 12) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
            @NotNull(message = "Indica los créditos") @Min(value = 0, message = "Entre 0 y 10") @Max(value = 10, message = "Entre 0 y 10") Integer creditos,
            @Min(0) Integer horasTeoricas,
            @Min(0) Integer horasPracticas,
            String descripcion,
            Boolean activa) {
    }

    public record PensumItem(
            @NotNull(message = "Elige la materia") Long materiaId,
            @NotNull(message = "Indica el período") @Min(value = 1, message = "Entre 1 y 20") @Max(value = 20, message = "Entre 1 y 20") Integer periodoSugerido) {
    }

    public record Prerrequisito(@NotNull(message = "Elige la materia requisito") Long prerrequisitoId) {
    }

    public record Periodo(
            @NotBlank(message = "El código es obligatorio") @Size(max = 10) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 60) String nombre,
            @NotNull(message = "Indica la fecha de inicio") LocalDate fechaInicio,
            @NotNull(message = "Indica la fecha de fin") LocalDate fechaFin,
            LocalDate inicioInscripcion,
            LocalDate finInscripcion,
            LocalDate fechaLimiteRetiro,
            @Pattern(regexp = "PLANIFICADO|INSCRIPCION|EN_CURSO|CERRADO", message = "Estado no válido") String estado,
            @Min(value = 1, message = "Entre 1 y 40") @Max(value = 40, message = "Entre 1 y 40") Integer maxCreditos) {
    }

    public record Docente(
            @Size(max = 10) String codigo,
            @Pattern(regexp = CEDULA, message = MENSAJE_CEDULA) String cedula,
            @NotBlank(message = "Los nombres son obligatorios") @Size(max = 60) String nombres,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 60) String apellidos,
            @Email(message = "Correo no válido") @Size(max = 120) String email,
            @Size(max = 20) String telefono,
            @Size(max = 120) String especialidad,
            @Size(max = 60) String gradoAcademico,
            Boolean activo,
            /** Crear también la cuenta de usuario (por defecto sí). */
            Boolean crearCuenta) {
    }

    public record Estudiante(
            @Size(max = 12) @Pattern(regexp = "^$|^\\d{4}-\\d{4}$", message = "Formato 2026-0001") String matricula,
            @Pattern(regexp = CEDULA, message = MENSAJE_CEDULA) String cedula,
            @NotBlank(message = "Los nombres son obligatorios") @Size(max = 60) String nombres,
            @NotBlank(message = "Los apellidos son obligatorios") @Size(max = 60) String apellidos,
            @Past(message = "Debe ser una fecha pasada") LocalDate fechaNacimiento,
            @Pattern(regexp = "^$|F|M", message = "F o M") String sexo,
            @Email(message = "Correo no válido") @Size(max = 120) String email,
            @Size(max = 20) String telefono,
            @Size(max = 200) String direccion,
            @NotNull(message = "Elige la carrera") Long carreraId,
            Long recintoId,
            Long periodoIngresoId,
            @Pattern(regexp = "ACTIVO|INACTIVO|SUSPENDIDO|GRADUADO|RETIRADO", message = "Estado no válido") String estado,
            Boolean crearCuenta) {
    }

    public record Seccion(
            @NotNull(message = "Elige la materia") Long materiaId,
            @NotNull(message = "Elige el período") Long periodoId,
            Long docenteId,
            @Size(max = 4) String numero,
            @Pattern(regexp = "PRESENCIAL|VIRTUAL|HIBRIDA", message = "Modalidad no válida") String modalidad,
            Long aulaId,
            @NotBlank(message = "Elige los días") String dias,
            @NotNull(message = "Indica la hora de inicio") LocalTime horaInicio,
            @NotNull(message = "Indica la hora de fin") LocalTime horaFin,
            @NotNull(message = "Indica el cupo") @Min(value = 1, message = "Entre 1 y 200") @Max(value = 200, message = "Entre 1 y 200") Integer cupo,
            @Pattern(regexp = "ABIERTA|CERRADA|CANCELADA", message = "Estado no válido") String estado) {
    }

    public record Inscripcion(Long estudianteId, @NotNull(message = "Elige la sección") Long seccionId) {
    }

    public record Calificacion(
            @DecimalMin(value = "0", message = "0 a 25") @DecimalMax(value = "25", message = "0 a 25") BigDecimal primerParcial,
            @DecimalMin(value = "0", message = "0 a 25") @DecimalMax(value = "25", message = "0 a 25") BigDecimal segundoParcial,
            @DecimalMin(value = "0", message = "0 a 20") @DecimalMax(value = "20", message = "0 a 20") BigDecimal practicas,
            @DecimalMin(value = "0", message = "0 a 30") @DecimalMax(value = "30", message = "0 a 30") BigDecimal examenFinal) {
    }
}
