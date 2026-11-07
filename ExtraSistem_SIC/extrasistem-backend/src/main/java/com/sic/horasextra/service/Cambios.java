package com.sic.horasextra.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/** Acumula las diferencias "Campo: antes → después" que se guardan en la auditoría. */
final class Cambios {

    private final List<String> lineas = new ArrayList<>();

    Cambios campo(String nombre, Object antes, Object despues) {
        String a = texto(antes);
        String d = texto(despues);
        if (!Objects.equals(a, d)) {
            lineas.add(nombre + ": " + (a == null ? "—" : a) + " → " + (d == null ? "—" : d));
        }
        return this;
    }

    boolean vacio() {
        return lineas.isEmpty();
    }

    String texto() {
        return String.join("\n", lineas);
    }

    /** Recorta espacios y convierte el texto vacío en null. */
    static String limpio(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

    static String siNo(boolean valor) {
        return valor ? "Sí" : "No";
    }

    private static String texto(Object valor) {
        if (valor == null) {
            return null;
        }
        if (valor instanceof Double d && d == Math.rint(d)) {
            return String.valueOf(d.longValue());
        }
        if (valor instanceof BigDecimal b) {
            return b.stripTrailingZeros().toPlainString();
        }
        return limpio(valor.toString());
    }
}
