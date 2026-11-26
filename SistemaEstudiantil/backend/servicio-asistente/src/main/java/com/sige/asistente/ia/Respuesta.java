package com.sige.asistente.ia;

import java.util.List;

/** Respuesta del asistente: texto en Markdown, consultas realizadas, modo (IA o BASICO) y consumo de tokens. */
public record Respuesta(String texto, List<String> herramientas, String modo, long tokensEntrada, long tokensSalida) {

    public static Respuesta basica(String texto, List<String> herramientas) {
        return new Respuesta(texto, herramientas, "BASICO", 0, 0);
    }
}
