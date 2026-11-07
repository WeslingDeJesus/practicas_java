package com.sic.horasextra.model;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "departamentos")
@Data
// Igualdad por id: Empleado y Departamento se referencian entre sí (supervisor) y
// el equals/hashCode/toString por defecto entraría en un ciclo infinito
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Departamento {

    @Id
    @EqualsAndHashCode.Include
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // "integer" explícito: en SQLite solo así la columna es autoincremental (alias de rowid)
    @Column(columnDefinition = "integer")
    private Long id;

    @NotBlank(message = "El código es obligatorio")
    @Size(max = 10, message = "Máximo 10 caracteres")
    @Column(nullable = false, unique = true, length = 10)
    private String codigo;

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 80, message = "Máximo 80 caracteres")
    @Column(nullable = false, unique = true, length = 80)
    private String nombre;

    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(name = "centro_costo", length = 20)
    private String centroCosto;

    /** Monto máximo de horas extra por mes (opcional), para controlar el gasto. */
    @DecimalMin(value = "0", message = "No puede ser negativo")
    @Column(name = "presupuesto_mensual", precision = 14, scale = 2)
    private BigDecimal presupuestoMensual;

    /** Empleado que aprueba en primer nivel las horas extra del departamento. */
    @ManyToOne
    @JoinColumn(name = "supervisor_id")
    @JsonIgnoreProperties(value = { "departamento", "salarioMensual" }, allowSetters = true)
    @ToString.Exclude
    private Empleado supervisor;

    @Builder.Default
    @Column(nullable = false)
    private boolean activo = true;
}
