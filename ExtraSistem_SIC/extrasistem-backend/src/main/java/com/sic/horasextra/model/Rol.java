package com.sic.horasextra.model;

/**
 * Niveles de acceso. Cada nivel incluye los permisos de los anteriores.
 * <ul>
 * <li>EMPLEADO: registra y consulta sus propias horas extra.</li>
 * <li>SUPERVISOR: además aprueba (1er nivel) las horas de los departamentos que supervisa.</li>
 * <li>RRHH: valida (2do nivel), gestiona empleados, departamentos, feriados y períodos de nómina.</li>
 * <li>ADMIN: además administra usuarios de cualquier nivel y las reglas de cálculo.</li>
 * </ul>
 */
public enum Rol {
    EMPLEADO(1, "Empleado"),
    SUPERVISOR(2, "Supervisor"),
    RRHH(3, "Recursos Humanos"),
    ADMIN(4, "Administrador");

    private final int nivel;
    private final String etiqueta;

    Rol(int nivel, String etiqueta) {
        this.nivel = nivel;
        this.etiqueta = etiqueta;
    }

    public int getNivel() {
        return nivel;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    public boolean alMenos(Rol otro) {
        return nivel >= otro.nivel;
    }
}
