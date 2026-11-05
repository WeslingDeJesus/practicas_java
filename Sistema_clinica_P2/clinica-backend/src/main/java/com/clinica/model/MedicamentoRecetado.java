package com.clinica.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Una línea de la receta. */
@Embeddable
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MedicamentoRecetado {

    @NotBlank(message = "Indica el medicamento")
    @Size(max = 120, message = "Máximo 120 caracteres")
    @Column(nullable = false, length = 120)
    private String medicamento;

    /** p. ej. "500 mg", "1 tableta". */
    @NotBlank(message = "Indica la dosis")
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(nullable = false, length = 60)
    private String dosis;

    /** p. ej. "Cada 8 horas". */
    @NotBlank(message = "Indica la frecuencia")
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(nullable = false, length = 60)
    private String frecuencia;

    /** p. ej. "7 días". */
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(length = 60)
    private String duracion;

    /** Cantidad a despachar, p. ej. "21 tabletas". */
    @Size(max = 40, message = "Máximo 40 caracteres")
    @Column(length = 40)
    private String cantidad;

    @Size(max = 200, message = "Máximo 200 caracteres")
    @Column(length = 200)
    private String indicaciones;
}
