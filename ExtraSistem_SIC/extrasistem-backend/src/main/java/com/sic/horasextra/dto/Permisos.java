package com.sic.horasextra.dto;

/** Acciones que el usuario conectado puede hacer sobre una solicitud. */
public record Permisos(boolean editar, boolean aprobar, boolean rechazar, boolean anular) {
}
