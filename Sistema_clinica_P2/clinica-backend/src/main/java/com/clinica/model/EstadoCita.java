package com.clinica.model;

/** Ciclo de vida de una cita. COMPLETADA, CANCELADA y NO_ASISTIO son estados finales. */
public enum EstadoCita {
    PROGRAMADA,
    CONFIRMADA,
    COMPLETADA,
    CANCELADA,
    NO_ASISTIO;

    public boolean esFinal() {
        return this == COMPLETADA || this == CANCELADA || this == NO_ASISTIO;
    }

    /** Las citas canceladas o perdidas no ocupan el horario del médico. */
    public boolean ocupaHorario() {
        return this != CANCELADA && this != NO_ASISTIO;
    }
}
