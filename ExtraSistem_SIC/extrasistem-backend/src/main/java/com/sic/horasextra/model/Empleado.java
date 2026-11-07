package com.sic.horasextra.model;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "empleados")
@Data
// Igualdad por id: Empleado y Departamento se referencian entre sí (supervisor) y
// el equals/hashCode/toString por defecto entraría en un ciclo infinito
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder(toBuilder = true)
public class Empleado {

    @Id
    @EqualsAndHashCode.Include
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // "integer" explícito: en SQLite solo así la columna es autoincremental (alias de rowid)
    @Column(columnDefinition = "integer")
    private Long id;

    /** Código interno / número de empleado. */
    @NotBlank(message = "El código es obligatorio")
    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(nullable = false, unique = true, length = 20)
    private String codigo;

    @NotBlank(message = "La cédula es obligatoria")
    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(nullable = false, unique = true, length = 20)
    private String cedula;

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(nullable = false, length = 60)
    private String nombre;

    @NotBlank(message = "El apellido es obligatorio")
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(nullable = false, length = 60)
    private String apellido;

    @NotBlank(message = "El cargo es obligatorio")
    @Size(max = 80, message = "Máximo 80 caracteres")
    @Column(nullable = false, length = 80)
    private String cargo;

    @NotNull(message = "El departamento es obligatorio")
    @ManyToOne(optional = false)
    @JoinColumn(name = "departamento_id", nullable = false)
    @ToString.Exclude
    private Departamento departamento;

    /** Base del cálculo de la tarifa por hora. Solo RRHH y administradores lo ven. */
    @NotNull(message = "El salario es obligatorio")
    @DecimalMin(value = "1", message = "Debe ser mayor que cero")
    @Column(name = "salario_mensual", nullable = false, precision = 14, scale = 2)
    private BigDecimal salarioMensual;

    @Email(message = "El email no es válido")
    @Size(max = 120, message = "Máximo 120 caracteres")
    @Column(length = 120)
    private String email;

    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(length = 20)
    private String telefono;

    @Column(name = "fecha_ingreso")
    private LocalDate fechaIngreso;

    @Builder.Default
    @Column(nullable = false)
    private boolean activo = true;

    public String getNombreCompleto() {
        return nombre + " " + apellido;
    }

    /** Copia sin datos salariales, para usuarios que no deben verlos. */
    public Empleado sinSalario() {
        return toBuilder().salarioMensual(null).build();
    }
}
