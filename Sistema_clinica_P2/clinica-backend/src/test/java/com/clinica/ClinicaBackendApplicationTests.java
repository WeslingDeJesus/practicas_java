package com.clinica;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "spring.datasource.url=jdbc:sqlite:file:clinica-test?mode=memory&cache=shared")
class ClinicaBackendApplicationTests {

    @Test
    void contextLoads() {
    }
}
