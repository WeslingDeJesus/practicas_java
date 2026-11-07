package com.sic.horasextra.seguridad;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** app.seguridad.* en application.properties */
@ConfigurationProperties(prefix = "app.seguridad")
public record SeguridadProperties(int horasSesion, int intentosMaximos, int minutosBloqueo) {

    public SeguridadProperties {
        horasSesion = horasSesion <= 0 ? 10 : horasSesion;
        intentosMaximos = intentosMaximos <= 0 ? 5 : intentosMaximos;
        minutosBloqueo = minutosBloqueo <= 0 ? 15 : minutosBloqueo;
    }
}
