package com.sic.horasextra.model;

import java.time.DayOfWeek;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Reglas de cálculo y datos de la empresa (una sola fila, id = 1).
 * Valores por defecto basados en el Código de Trabajo de la R.D.: horas extra con 35 % de
 * recargo, nocturnas (21:00 a 07:00) con recargo mayor, descanso semanal y feriados al 100 %.
 * Todo es editable por el administrador.
 */
@Entity
@Table(name = "configuracion")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Configuracion {

    public static final long ID = 1L;

    @Id
    private Long id;

    @NotBlank(message = "El nombre de la empresa es obligatorio")
    @Size(max = 120, message = "Máximo 120 caracteres")
    @Column(name = "nombre_empresa", nullable = false, length = 120)
    private String nombreEmpresa;

    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(length = 20)
    private String rnc;

    @Size(max = 200, message = "Máximo 200 caracteres")
    @Column(length = 200)
    private String direccion;

    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(length = 20)
    private String telefono;

    @NotBlank(message = "La moneda es obligatoria")
    @Size(max = 5, message = "Máximo 5 caracteres")
    @Column(nullable = false, length = 5)
    private String moneda;

    /** Salario diario = salario mensual / este valor (23.83 en R.D.). */
    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "1", message = "Mínimo 1")
    @DecimalMax(value = "31", message = "Máximo 31")
    @Column(name = "dias_laborables_mes", nullable = false)
    private Double diasLaborablesMes;

    /** Tarifa por hora = salario diario / este valor. */
    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "1", message = "Mínimo 1")
    @DecimalMax(value = "24", message = "Máximo 24")
    @Column(name = "horas_jornada_diaria", nullable = false)
    private Double horasJornadaDiaria;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "0", message = "No puede ser negativo")
    @DecimalMax(value = "500", message = "Máximo 500")
    @Column(name = "recargo_diurno", nullable = false)
    private Double recargoDiurno;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "0", message = "No puede ser negativo")
    @DecimalMax(value = "500", message = "Máximo 500")
    @Column(name = "recargo_nocturno", nullable = false)
    private Double recargoNocturno;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "0", message = "No puede ser negativo")
    @DecimalMax(value = "500", message = "Máximo 500")
    @Column(name = "recargo_descanso", nullable = false)
    private Double recargoDescanso;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "0", message = "No puede ser negativo")
    @DecimalMax(value = "500", message = "Máximo 500")
    @Column(name = "recargo_feriado", nullable = false)
    private Double recargoFeriado;

    @NotNull(message = "Obligatorio")
    @Column(name = "inicio_nocturno", nullable = false)
    private LocalTime inicioNocturno;

    @NotNull(message = "Obligatorio")
    @Column(name = "fin_nocturno", nullable = false)
    private LocalTime finNocturno;

    @NotNull(message = "Obligatorio")
    @Enumerated(EnumType.STRING)
    @Column(name = "dia_descanso", nullable = false, length = 10)
    private DayOfWeek diaDescanso;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "0.5", message = "Mínimo 0.5")
    @DecimalMax(value = "16", message = "Máximo 16")
    @Column(name = "max_horas_diarias", nullable = false)
    private Double maxHorasDiarias;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "1", message = "Mínimo 1")
    @DecimalMax(value = "100", message = "Máximo 100")
    @Column(name = "max_horas_semanales", nullable = false)
    private Double maxHorasSemanales;

    @NotNull(message = "Obligatorio")
    @DecimalMin(value = "1", message = "Mínimo 1")
    @DecimalMax(value = "400", message = "Máximo 400")
    @Column(name = "max_horas_mensuales", nullable = false)
    private Double maxHorasMensuales;

    /** true: rechaza registros que superen un límite. false: los acepta marcados con aviso. */
    @Column(name = "bloquear_exceso", nullable = false)
    private boolean bloquearExceso;

    /** Días hacia atrás que un empleado o supervisor puede registrar (RRHH no tiene límite). */
    @NotNull(message = "Obligatorio")
    @Min(value = 0, message = "No puede ser negativo")
    @Max(value = 365, message = "Máximo 365")
    @Column(name = "dias_retroactivos", nullable = false)
    private Integer diasRetroactivos;

    /** true: aprobación en dos niveles (supervisor + RRHH). false: basta con el supervisor. */
    @Column(name = "requiere_validacion_rrhh", nullable = false)
    private boolean requiereValidacionRrhh;
}
