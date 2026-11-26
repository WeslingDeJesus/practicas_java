package com.sige.comun.seguridad;

/** Roles del sistema. La referencia del usuario apunta al estudiante o docente del servicio académico. */
public enum Rol {
    ESTUDIANTE("Estudiante"),
    DOCENTE("Docente"),
    ADMIN("Administrador");

    private final String etiqueta;

    Rol(String etiqueta) {
        this.etiqueta = etiqueta;
    }

    public String getEtiqueta() {
        return etiqueta;
    }
}
