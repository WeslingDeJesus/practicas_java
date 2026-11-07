package com.sic.horasextra.seguridad;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/** Generación de tokens de sesión y contraseñas temporales. */
public final class Tokens {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String LETRAS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String DIGITOS = "23456789";

    private Tokens() {
    }

    public static String nuevoToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String sha256(String texto) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(texto.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** 10 caracteres sin símbolos ambiguos (0/O, 1/l), con letras y dígitos. */
    public static String passwordTemporal() {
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
