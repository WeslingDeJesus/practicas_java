package com.sic.horasextra.dto;

import jakarta.validation.constraints.Size;

public record ComentarioRequest(@Size(max = 500, message = "Máximo 500 caracteres") String comentario) {
}
