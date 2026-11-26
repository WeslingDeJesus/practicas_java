-- =====================================================================
-- servicio-campus · base sige_campus · TABLAS
-- Coordenadas en grados decimales (WGS84), las mismas que usan OpenStreetMap y Google Maps.
-- =====================================================================

ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS recintos (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo       VARCHAR(10)  NOT NULL,
    nombre       VARCHAR(120) NOT NULL,
    direccion    VARCHAR(200) NOT NULL,
    ciudad       VARCHAR(80)  NOT NULL,
    provincia    VARCHAR(80)  NULL,
    telefono     VARCHAR(20)  NULL,
    email        VARCHAR(120) NULL,
    horario      VARCHAR(200) NULL,
    descripcion  TEXT NULL,
    latitud      DECIMAL(10,7) NOT NULL,
    longitud     DECIMAL(10,7) NOT NULL,
    es_principal TINYINT(1) NOT NULL DEFAULT 0,
    activo       TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_recintos_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS edificios (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    recinto_id  BIGINT NOT NULL,
    codigo      VARCHAR(10)  NOT NULL,
    nombre      VARCHAR(120) NOT NULL,
    descripcion VARCHAR(255) NULL,
    pisos       INT NOT NULL DEFAULT 1,
    latitud     DECIMAL(10,7) NULL,
    longitud    DECIMAL(10,7) NULL,
    activo      TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_edificios_codigo (recinto_id, codigo),
    CONSTRAINT fk_edificios_recinto FOREIGN KEY (recinto_id) REFERENCES recintos (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS aulas (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    edificio_id BIGINT NOT NULL,
    codigo      VARCHAR(12)  NOT NULL,
    nombre      VARCHAR(120) NOT NULL,
    tipo        ENUM('AULA','LABORATORIO','AUDITORIO','TALLER','SALA') NOT NULL DEFAULT 'AULA',
    capacidad   INT NOT NULL,
    piso        INT NOT NULL DEFAULT 1,
    recursos    VARCHAR(255) NULL,
    accesible   TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Acceso para personas con movilidad reducida',
    activa      TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_aulas_codigo (edificio_id, codigo),
    CONSTRAINT fk_aulas_edificio FOREIGN KEY (edificio_id) REFERENCES edificios (id),
    CONSTRAINT ck_aulas_capacidad CHECK (capacidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
