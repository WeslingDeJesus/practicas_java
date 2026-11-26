-- =====================================================================
-- servicio-comunicaciones · base sige_comunicaciones · TABLAS
-- Anuncios, calendario académico, trámites (procesos) y preguntas frecuentes.
-- Los índices FULLTEXT permiten la búsqueda por relevancia que usa el asistente IA.
-- =====================================================================

ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS anuncios (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    titulo          VARCHAR(160) NOT NULL,
    contenido       TEXT NOT NULL,
    categoria       ENUM('GENERAL','ACADEMICO','ADMINISTRATIVO','FINANCIERO','EVENTO','URGENTE') NOT NULL DEFAULT 'GENERAL',
    audiencia       ENUM('TODOS','ESTUDIANTES','DOCENTES') NOT NULL DEFAULT 'TODOS',
    recinto_id      BIGINT NULL COMMENT 'sige_campus.recintos.id; NULL = todos los recintos',
    recinto_nombre  VARCHAR(120) NULL,
    fijado          TINYINT(1) NOT NULL DEFAULT 0,
    publicado_desde DATE NOT NULL,
    publicado_hasta DATE NULL,
    autor           VARCHAR(120) NULL,
    creado_en       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY ix_anuncios_vigencia (publicado_desde, publicado_hasta),
    FULLTEXT KEY ft_anuncios (titulo, contenido)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventos (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    titulo         VARCHAR(160) NOT NULL,
    descripcion    TEXT NULL,
    tipo           ENUM('INSCRIPCION','CLASES','EXAMENES','RETIRO','FERIADO','PAGOS','GRADUACION','ACTIVIDAD') NOT NULL,
    fecha_inicio   DATE NOT NULL,
    fecha_fin      DATE NULL,
    periodo_codigo VARCHAR(10) NULL,
    recinto_id     BIGINT NULL,
    recinto_nombre VARCHAR(120) NULL,
    KEY ix_eventos_fechas (fecha_inicio, fecha_fin),
    FULLTEXT KEY ft_eventos (titulo, descripcion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tramites (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo       VARCHAR(12) NOT NULL,
    nombre       VARCHAR(150) NOT NULL,
    categoria    ENUM('REGISTRO','ACADEMICO','FINANZAS','BIENESTAR','GRADUACION','TECNOLOGIA') NOT NULL,
    descripcion  TEXT NOT NULL,
    requisitos   TEXT NULL COMMENT 'Un requisito por línea',
    pasos        TEXT NULL COMMENT 'Un paso por línea',
    costo        DECIMAL(10,2) NOT NULL DEFAULT 0,
    duracion     VARCHAR(80) NULL,
    departamento VARCHAR(120) NULL,
    modalidad    ENUM('PRESENCIAL','EN_LINEA','MIXTA') NOT NULL DEFAULT 'MIXTA',
    activo       TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_tramites_codigo (codigo),
    FULLTEXT KEY ft_tramites (nombre, descripcion, requisitos, pasos)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS preguntas_frecuentes (
    id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    categoria VARCHAR(60) NOT NULL,
    pregunta  VARCHAR(300) NOT NULL,
    respuesta TEXT NOT NULL,
    orden     INT NOT NULL DEFAULT 0,
    activa    TINYINT(1) NOT NULL DEFAULT 1,
    FULLTEXT KEY ft_faq (pregunta, respuesta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
