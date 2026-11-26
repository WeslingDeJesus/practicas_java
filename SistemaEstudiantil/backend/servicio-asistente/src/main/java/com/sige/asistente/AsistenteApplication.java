package com.sige.asistente;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Microservicio del asistente IA — puerto 9005. */
@SpringBootApplication(scanBasePackages = "com.sige")
public class AsistenteApplication {

    public static void main(String[] args) {
        SpringApplication.run(AsistenteApplication.class, args);
    }
}
