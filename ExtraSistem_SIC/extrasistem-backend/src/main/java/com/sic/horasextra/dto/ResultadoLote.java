package com.sic.horasextra.dto;

import java.util.List;

public record ResultadoLote(int procesadas, List<String> errores) {
}
