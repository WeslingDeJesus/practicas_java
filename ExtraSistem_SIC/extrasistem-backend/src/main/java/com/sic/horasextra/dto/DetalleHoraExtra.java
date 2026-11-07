package com.sic.horasextra.dto;

import java.util.List;

import com.sic.horasextra.model.Aprobacion;
import com.sic.horasextra.model.HoraExtra;

public record DetalleHoraExtra(HoraExtra registro, List<Aprobacion> historial, Permisos permisos) {
}
