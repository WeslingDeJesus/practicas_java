package com.sic.horasextra.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Horas extra trabajadas por un empleado en una jornada. Los importes se calculan al
 * registrar/corregir y quedan fijos: si luego cambia el salario o las reglas, lo ya
 * registrado no varía.
 */
@Entity
@Table(name = "horas_extra", indexes = {
        @Index(name = "ix_he_empleado_fecha", columnList = "empleado_id, fecha"),
        @Index(name = "ix_he_estado", columnList = "estado") })
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HoraExtra {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // "integer" explícito: en SQLite solo así la columna es autoincremental (alias de rowid)
    @Column(columnDefinition = "integer")
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "empleado_id", nullable = false)
    @JsonIgnoreProperties({ "salarioMensual" })
    private Empleado empleado;

    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    /** Si es menor o igual que la hora de inicio, termina al día siguiente. */
    @Column(name = "hora_fin", nullable = false)
    private LocalTime horaFin;

    @Column(nullable = false, length = 300)
    private String motivo;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_dia", nullable = false, length = 10)
    private TipoDia tipoDia;

    @Column(name = "horas_diurnas", nullable = false)
    private double horasDiurnas;

    @Column(name = "horas_nocturnas", nullable = false)
    private double horasNocturnas;

    @Column(name = "horas_totales", nullable = false)
    private double horasTotales;

    @Column(name = "tarifa_hora", nullable = false, precision = 14, scale = 2)
    private BigDecimal tarifaHora;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal monto;

    /** Supera algún límite diario/semanal/mensual (solo aviso si la configuración lo permite). */
    @Column(name = "excede_limite", nullable = false)
    private boolean excedeLimite;

    @Column(name = "aviso_limite", length = 300)
    private String avisoLimite;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoHoraExtra estado;

    @ManyToOne
    @JoinColumn(name = "periodo_id")
    private PeriodoNomina periodo;

    /** Usuario que registró las horas (puede ser el empleado o su supervisor). */
    @Column(name = "registrado_por", nullable = false, length = 40)
    private String registradoPor;

    @Column(name = "fecha_registro", nullable = false)
    private LocalDateTime fechaRegistro;

    @Column(name = "fecha_actualizacion")
    private LocalDateTime fechaActualizacion;

    @PrePersist
    void prePersist() {
        if (fechaRegistro == null) {
            fechaRegistro = LocalDateTime.now();
        }
    }

    @PreUpdate
    void preUpdate() {
        fechaActualizacion = LocalDateTime.now();
    }

    /** Inicio real de las horas. */
    public LocalDateTime inicio() {
        return fecha.atTime(horaInicio);
    }

    /** Fin real: si la hora de fin no es posterior a la de inicio, cae al día siguiente. */
    public LocalDateTime fin() {
        return horaFin.isAfter(horaInicio) ? fecha.atTime(horaFin) : fecha.plusDays(1).atTime(horaFin);
    }
}
