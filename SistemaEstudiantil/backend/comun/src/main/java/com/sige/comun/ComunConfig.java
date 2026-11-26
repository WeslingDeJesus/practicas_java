package com.sige.comun;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.sige.comun.datos.BaseDatosProperties;
import com.sige.comun.seguridad.AuthInterceptor;
import com.sige.comun.seguridad.SeguridadProperties;

/**
 * Configuración compartida. Cada microservicio la activa al escanear el paquete "com.sige"
 * con {@code @SpringBootApplication(scanBasePackages = "com.sige")}.
 */
@Configuration
@EnableConfigurationProperties({ SeguridadProperties.class, BaseDatosProperties.class })
public class ComunConfig implements WebMvcConfigurer {

    private final AuthInterceptor authInterceptor;
    private final SeguridadProperties seguridad;

    public ComunConfig(AuthInterceptor authInterceptor, SeguridadProperties seguridad) {
        this.authInterceptor = authInterceptor;
        this.seguridad = seguridad;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor)
                .addPathPatterns("/api/**")
                .excludePathPatterns(seguridad.rutasPublicas());
    }
}
