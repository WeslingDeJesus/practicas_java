package com.sige.asistente.ia;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AsistenteBasicoTest {

    @Test
    void normalizaAcentosSignosYMayusculas() {
        assertThat(AsistenteBasico.normalizar("¿Cuándo son los EXÁMENES finales?")).isEqualTo("cuando son los examenes finales");
        assertThat(AsistenteBasico.normalizar("  ¡Hola!   ")).isEqualTo("hola");
    }

    @Test
    void formateaLosDiasDeLaSemana() {
        assertThat(AsistenteBasico.dias("LU,MI")).isEqualTo("lun y mié");
        assertThat(AsistenteBasico.dias("LU,MI,VI")).isEqualTo("lun, mié y vie");
        assertThat(AsistenteBasico.dias("SA")).isEqualTo("sáb");
        assertThat(AsistenteBasico.dias(null)).isEmpty();
    }
}
