package com.sic.horasextra.seguridad;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import com.sic.horasextra.model.Rol;

/**
 * Nivel mínimo para usar un endpoint (en el método o en todo el controlador).
 * Sin la anotación basta con haber iniciado sesión.
 */
@Target({ ElementType.METHOD, ElementType.TYPE })
@Retention(RetentionPolicy.RUNTIME)
public @interface Requiere {

    Rol value();
}
