-- =====================================================================
-- servicio-auth · base sige_auth · TABLAS
-- =====================================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario               VARCHAR(40)  NOT NULL,
    password_hash         VARCHAR(100) NOT NULL,
    nombre                VARCHAR(120) NOT NULL,
    email                 VARCHAR(120) NULL,
    rol                   ENUM('ESTUDIANTE','DOCENTE','ADMIN') NOT NULL,
    referencia_id         BIGINT NULL COMMENT 'id del estudiante o docente en sige_academico',
    activo                TINYINT(1) NOT NULL DEFAULT 1,
    debe_cambiar_password TINYINT(1) NOT NULL DEFAULT 0,
    intentos_fallidos     INT NOT NULL DEFAULT 0,
    bloqueado_hasta       DATETIME NULL,
    ultimo_acceso         DATETIME NULL,
    creado_en             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_usuarios_usuario (usuario),
    UNIQUE KEY uk_usuarios_referencia (rol, referencia_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bitacora_accesos (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NULL,
    usuario    VARCHAR(40) NOT NULL,
    evento     ENUM('LOGIN_OK','LOGIN_FALLIDO','BLOQUEO','CAMBIO_PASSWORD','RESTABLECIMIENTO','DESBLOQUEO') NOT NULL,
    ip         VARCHAR(45) NULL,
    detalle    VARCHAR(200) NULL,
    fecha      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY ix_bitacora_fecha (fecha),
    CONSTRAINT fk_bitacora_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
