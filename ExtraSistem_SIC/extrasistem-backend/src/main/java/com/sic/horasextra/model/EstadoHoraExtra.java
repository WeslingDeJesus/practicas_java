package com.sic.horasextra.model;

/** Ciclo de vida de una solicitud de horas extra. */
public enum EstadoHoraExtra {
    /** Registrada, espera la aprobación del supervisor. */
    PENDIENTE,
    /** Aprobada por el supervisor, espera la validación de RRHH. */
    APROBADA_SUPERVISOR,
    /** Validada por RRHH: lista para pagarse en la próxima nómina. */
    APROBADA,
    /** Incluida en un período de nómina cerrado. Ya no se modifica. */
    PAGADA,
    RECHAZADA,
    ANULADA;

    /** Estados que cuentan para límites y solapamientos. */
    public boolean vigente() {
        return this != RECHAZADA && this != ANULADA;
    }
}
