package com.sige.comun.datos;

import java.text.Normalizer;
import java.util.Map;

/** Conversión de los valores que devuelven los procedimientos (mapas) y otros servicios (JSON). */
public final class Valores {

    private Valores() {
    }

    public static Long numero(Object valor) {
        if (valor == null) {
            return null;
        }
        if (valor instanceof Number n) {
            return n.longValue();
        }
        return Long.valueOf(valor.toString());
    }

    public static Long numero(Map<String, Object> fila, String campo) {
        return numero(fila.get(campo));
    }

    public static boolean bool(Object valor) {
        return valor instanceof Boolean b ? b : valor instanceof Number n && n.intValue() != 0;
    }

    public static String texto(Map<String, Object> fila, String campo) {
        Object v = fila.get(campo);
        return v == null ? null : v.toString();
    }

    /** "Pérez Núñez" -> "pereznunez" (para generar nombres de usuario). */
    public static String sinAcentos(String texto) {
        String normal = Normalizer.normalize(texto == null ? "" : texto, Normalizer.Form.NFD);
        return normal.replaceAll("\\p{M}", "").toLowerCase().replaceAll("[^a-z0-9]", "");
    }

    public static String vacioANulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
