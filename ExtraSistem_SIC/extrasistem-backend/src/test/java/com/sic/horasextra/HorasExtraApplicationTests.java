package com.sic.horasextra;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = { "spring.datasource.url=jdbc:sqlite:file:prueba?mode=memory&cache=shared",
        "spring.jpa.hibernate.ddl-auto=create-drop" })
class HorasExtraApplicationTests {

    @Test
    void contextLoads() {
    }
}
