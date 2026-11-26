package com.sige.comun.datos;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * sige.db.* — al arrancar se ejecutan los scripts classpath:db/*.sql en orden alfabético
 * (tablas, procedimientos almacenados y, si {@code datosDemo} es true, los datos de ejemplo).
 */
@ConfigurationProperties(prefix = "sige.db")
public record BaseDatosProperties(Boolean inicializar, Boolean datosDemo) {

    public BaseDatosProperties {
        inicializar = inicializar == null || inicializar;
        datosDemo = datosDemo == null || datosDemo;
    }
}
