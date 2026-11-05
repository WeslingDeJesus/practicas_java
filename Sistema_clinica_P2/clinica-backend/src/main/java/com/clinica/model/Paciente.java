package com.clinica.model;

import java.time.LocalDate;
import java.time.Period;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "pacientes")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Cédula o pasaporte. */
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

    @NotNull(message = "La fecha de nacimiento es obligatoria")
    @Past(message = "Debe ser una fecha pasada")
    @Column(name = "fecha_nacimiento", nullable = false)
    private LocalDate fechaNacimiento;

    @NotNull(message = "El sexo es obligatorio")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Sexo sexo;

    @Size(max = 20, message = "Máximo 20 caracteres")
    @Column(length = 20)
    private String telefono;

    @Email(message = "El email no es válido")
    @Size(max = 120, message = "Máximo 120 caracteres")
    @Column(length = 120)
    private String email;

    @Size(max = 200, message = "Máximo 200 caracteres")
    @Column(length = 200)
    private String direccion;

    @Size(max = 5, message = "Máximo 5 caracteres")
    @Column(name = "tipo_sangre", length = 5)
    private String tipoSangre;

    @Size(max = 500, message = "Máximo 500 caracteres")
    @Column(length = 500)
    private String alergias;

    /** Enfermedades crónicas, cirugías, antecedentes familiares… */
    @Size(max = 1000, message = "Máximo 1000 caracteres")
    @Column(length = 1000)
    private String antecedentes;

    @Size(max = 80, message = "Máximo 80 caracteres")
    @Column(name = "seguro_medico", length = 80)
    private String seguroMedico;

    @Size(max = 40, message = "Máximo 40 caracteres")
    @Column(name = "numero_afiliado", length = 40)
    private String numeroAfiliado;

    @Column(name = "fecha_registro", updatable = false)
    private LocalDate fechaRegistro;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public Integer getEdad() {
        return fechaNacimiento == null ? null : Period.between(fechaNacimiento, LocalDate.now()).getYears();
    }

    public String nombreCompleto() {
        return nombre + " " + apellido;
    }

    @PrePersist
    void prePersist() {
        if (fechaRegistro == null) {
            fechaRegistro = LocalDate.now();
        }
    }
}
