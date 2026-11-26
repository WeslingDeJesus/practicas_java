package com.sige.comun.seguridad;

import java.security.SecureRandom;

/** Contraseñas temporales legibles (sin 0/O ni 1/l). */
public final class Claves {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String LETRAS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String DIGITOS = "23456789";

    private Claves() {
    }

    /** 10 caracteres con al menos una letra y un dígito. */
    public static String temporal() {
        String todos = LETRAS + DIGITOS;
        StringBuilder sb = new StringBuilder();
        sb.append(LETRAS.charAt(RANDOM.nextInt(LETRAS.length())));
        sb.append(DIGITOS.charAt(RANDOM.nextInt(DIGITOS.length())));
        while (sb.length() < 10) {
            sb.insert(RANDOM.nextInt(sb.length() + 1), todos.charAt(RANDOM.nextInt(todos.length())));
        }
        return sb.toString();
    }
}
