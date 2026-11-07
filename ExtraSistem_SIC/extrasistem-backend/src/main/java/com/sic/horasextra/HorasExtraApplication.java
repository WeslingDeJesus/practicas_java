package com.sic.horasextra;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class HorasExtraApplication {

    public static void main(String[] args) {
        SpringApplication.run(HorasExtraApplication.class, args);
    }
}
