package com.sige.campus;

import java.math.BigDecimal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Microservicio de recintos, edificios y aulas — puerto 9003. */
@SpringBootApplication(scanBasePackages = "com.sige")
public class CampusApplication {

    public static void main(String[] args) {
        SpringApplication.run(CampusApplication.class, args);
    }

    public record RecintoSolicitud(
            @NotBlank(message = "El código es obligatorio") @Size(max = 10) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
            @NotBlank(message = "La dirección es obligatoria") @Size(max = 200) String direccion,
            @NotBlank(message = "La ciudad es obligatoria") @Size(max = 80) String ciudad,
            @Size(max = 80) String provincia,
            @Size(max = 20) String telefono,
            @Email(message = "Correo no válido") @Size(max = 120) String email,
            @Size(max = 200) String horario,
            String descripcion,
            @NotNull(message = "Indica la latitud (puedes marcarla en el mapa)")
            @DecimalMin(value = "-90", message = "Entre -90 y 90") @DecimalMax(value = "90", message = "Entre -90 y 90") BigDecimal latitud,
            @NotNull(message = "Indica la longitud (puedes marcarla en el mapa)")
            @DecimalMin(value = "-180", message = "Entre -180 y 180") @DecimalMax(value = "180", message = "Entre -180 y 180") BigDecimal longitud,
            Boolean esPrincipal,
            Boolean activo) {
    }

    public record EdificioSolicitud(
            @NotNull(message = "Elige el recinto") Long recintoId,
            @NotBlank(message = "El código es obligatorio") @Size(max = 10) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
            @Size(max = 255) String descripcion,
            @Min(value = 1, message = "Entre 1 y 50") @Max(value = 50, message = "Entre 1 y 50") Integer pisos,
            @DecimalMin(value = "-90") @DecimalMax(value = "90") BigDecimal latitud,
            @DecimalMin(value = "-180") @DecimalMax(value = "180") BigDecimal longitud,
            Boolean activo) {
    }

    public record AulaSolicitud(
            @NotNull(message = "Elige el edificio") Long edificioId,
            @NotBlank(message = "El código es obligatorio") @Size(max = 12) String codigo,
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
            @Pattern(regexp = "AULA|LABORATORIO|AUDITORIO|TALLER|SALA", message = "Tipo no válido") String tipo,
            @NotNull(message = "Indica la capacidad") @Min(value = 1, message = "Entre 1 y 1000") @Max(value = 1000, message = "Entre 1 y 1000") Integer capacidad,
            @Min(value = 0, message = "No puede ser negativo") Integer piso,
            @Size(max = 255) String recursos,
            Boolean accesible,
            Boolean activa) {
    }
}
