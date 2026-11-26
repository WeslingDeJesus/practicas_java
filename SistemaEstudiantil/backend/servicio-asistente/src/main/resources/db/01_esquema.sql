-- =====================================================================
-- servicio-asistente · base sige_asistente · TABLAS
-- Historial de conversaciones con el asistente IA (cada usuario solo ve las suyas).
-- =====================================================================

ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversaciones (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id     BIGINT NOT NULL COMMENT 'sige_auth.usuarios.id',
    usuario        VARCHAR(40) NOT NULL,
    rol            VARCHAR(20) NOT NULL,
    titulo         VARCHAR(120) NOT NULL,
    creada_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY ix_conversaciones_usuario (usuario_id, actualizada_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mensajes (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    conversacion_id BIGINT NOT NULL,
    rol             ENUM('USUARIO','ASISTENTE') NOT NULL,
    contenido       MEDIUMTEXT NOT NULL,
    herramientas    VARCHAR(500) NULL COMMENT 'Consultas que hizo el asistente para responder',
    modo            ENUM('IA','BASICO') NULL,
    tokens_entrada  INT NULL,
    tokens_salida   INT NULL,
    util            TINYINT(1) NULL COMMENT 'Valoración del usuario: 1 útil, 0 no útil',
    creado_en       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY ix_mensajes_conversacion (conversacion_id, id),
    CONSTRAINT fk_mensajes_conversacion FOREIGN KEY (conversacion_id) REFERENCES conversaciones (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
