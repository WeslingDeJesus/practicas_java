package com.clinica.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "medicos")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Medico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(nullable = false, length = 60)
    private String nombre;

    @NotBlank(message = "El apellido es obligatorio")
    @Size(max = 60, message = "Máximo 60 caracteres")
    @Column(nullable = false, length = 60)
    private String apellido;

    @NotBlank(message = "La especialidad es obligatoria")
    @Size(max = 80, message = "Máximo 80 caracteres")
    @Column(nullable = false, length = 80)
    private String especialidad;

    /** Número de exequátur (licencia para ejercer). */
    @NotBlank(message = "El exequátur es obligatorio")
    @Size(max = 30, message = "Máximo 30 caracteres")
    @Column(nullable = false, unique = true, length = 30)
    private String exequatur;

    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(length = 20)
    private String telefono;

    @Email(message = "El email no es válido")
    @Size(max = 120, message = "Máximo 120 caracteres")
    @Column(length = 120)
    private String email;

    @Size(max = 30, message = "Máximo 30 caracteres")
    @Column(length = 30)
    private String consultorio;

    /** Texto libre, p. ej. "Lun a Vie 8:00 a 12:00". */
    @Size(max = 100, message = "Máximo 100 caracteres")
    @Column(length = 100)
    private String horario;

    @Builder.Default
    @Column(nullable = false)
    private boolean activo = true;

    public String nombreCompleto() {
        return "Dr(a). " + nombre + " " + apellido;
    }
}
