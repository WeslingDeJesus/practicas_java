package com.sic.horasextra.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Período de pago. Al cerrarlo, las horas aprobadas dentro del rango pasan a "Pagada"
 * y ya no se pueden registrar ni modificar horas en esas fechas.
 */
@Entity
@Table(name = "periodos_nomina")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PeriodoNomina {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // "integer" explícito: en SQLite solo así la columna es autoincremental (alias de rowid)
    @Column(columnDefinition = "integer")
    private Long id;

    @Column(nullable = false, length = 80)
    private String nombre;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_fin", nullable = false)
    private LocalDate fechaFin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private EstadoPeriodo estado;

    @Column(name = "fecha_cierre")
    private LocalDateTime fechaCierre;

    @Column(name = "cerrado_por", length = 40)
    private String cerradoPor;

    @Column(name = "cantidad_registros")
    private Integer cantidadRegistros;

    @Column(name = "total_horas")
    private Double totalHoras;

    @Column(name = "total_monto", precision = 14, scale = 2)
    private BigDecimal totalMonto;

    @Column(length = 300)
    private String observaciones;
}
