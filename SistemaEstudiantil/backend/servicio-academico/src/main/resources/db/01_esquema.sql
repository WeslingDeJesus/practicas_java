-- =====================================================================
-- servicio-academico · base sige_academico · TABLAS
-- recinto_id / aula_id apuntan a sige_campus (otro microservicio): no hay
-- clave foránea entre bases; se guarda además el nombre como "foto" del dato.
-- =====================================================================

ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS carreras (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo            VARCHAR(10)  NOT NULL,
    nombre            VARCHAR(120) NOT NULL,
    facultad          VARCHAR(120) NOT NULL,
    titulo            VARCHAR(150) NULL,
    creditos_totales  INT NOT NULL DEFAULT 0,
    duracion_periodos INT NOT NULL DEFAULT 12,
    descripcion       TEXT NULL,
    activa            TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_carreras_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS materias (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo          VARCHAR(12)  NOT NULL,
    nombre          VARCHAR(120) NOT NULL,
    creditos        INT NOT NULL,
    horas_teoricas  INT NOT NULL DEFAULT 0,
    horas_practicas INT NOT NULL DEFAULT 0,
    descripcion     TEXT NULL,
    activa          TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_materias_codigo (codigo),
    CONSTRAINT ck_materias_creditos CHECK (creditos BETWEEN 0 AND 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Plan de estudios: qué materias tiene cada carrera y en qué período (cuatrimestre) se sugiere cursarlas
CREATE TABLE IF NOT EXISTS pensum (
    carrera_id       BIGINT NOT NULL,
    materia_id       BIGINT NOT NULL,
    periodo_sugerido INT NOT NULL,
    PRIMARY KEY (carrera_id, materia_id),
    CONSTRAINT fk_pensum_carrera FOREIGN KEY (carrera_id) REFERENCES carreras (id) ON DELETE CASCADE,
    CONSTRAINT fk_pensum_materia FOREIGN KEY (materia_id) REFERENCES materias (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS prerrequisitos (
    materia_id       BIGINT NOT NULL,
    prerrequisito_id BIGINT NOT NULL,
    PRIMARY KEY (materia_id, prerrequisito_id),
    CONSTRAINT fk_prerreq_materia FOREIGN KEY (materia_id) REFERENCES materias (id) ON DELETE CASCADE,
    CONSTRAINT fk_prerreq_requisito FOREIGN KEY (prerrequisito_id) REFERENCES materias (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS periodos (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo              VARCHAR(10) NOT NULL,
    nombre              VARCHAR(60) NOT NULL,
    fecha_inicio        DATE NOT NULL,
    fecha_fin           DATE NOT NULL,
    inicio_inscripcion  DATE NULL,
    fin_inscripcion     DATE NULL,
    fecha_limite_retiro DATE NULL,
    estado              ENUM('PLANIFICADO','INSCRIPCION','EN_CURSO','CERRADO') NOT NULL DEFAULT 'PLANIFICADO',
    actual              TINYINT(1) NOT NULL DEFAULT 0,
    max_creditos        INT NOT NULL DEFAULT 24,
    UNIQUE KEY uk_periodos_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS docentes (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo          VARCHAR(10)  NOT NULL,
    cedula          VARCHAR(13)  NULL,
    nombres         VARCHAR(60)  NOT NULL,
    apellidos       VARCHAR(60)  NOT NULL,
    email           VARCHAR(120) NULL,
    telefono        VARCHAR(20)  NULL,
    especialidad    VARCHAR(120) NULL,
    grado_academico VARCHAR(60)  NULL,
    activo          TINYINT(1) NOT NULL DEFAULT 1,
    creado_en       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_docentes_codigo (codigo),
    UNIQUE KEY uk_docentes_cedula (cedula)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS estudiantes (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    matricula          VARCHAR(12)  NOT NULL,
    cedula             VARCHAR(13)  NULL,
    nombres            VARCHAR(60)  NOT NULL,
    apellidos          VARCHAR(60)  NOT NULL,
    fecha_nacimiento   DATE NULL,
    sexo               ENUM('F','M') NULL,
    email              VARCHAR(120) NULL,
    telefono           VARCHAR(20)  NULL,
    direccion          VARCHAR(200) NULL,
    carrera_id         BIGINT NOT NULL,
    recinto_id         BIGINT NULL COMMENT 'sige_campus.recintos.id',
    recinto_nombre     VARCHAR(120) NULL,
    periodo_ingreso_id BIGINT NULL,
    estado             ENUM('ACTIVO','INACTIVO','SUSPENDIDO','GRADUADO','RETIRADO') NOT NULL DEFAULT 'ACTIVO',
    creado_en          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_estudiantes_matricula (matricula),
    UNIQUE KEY uk_estudiantes_cedula (cedula),
    KEY ix_estudiantes_carrera (carrera_id),
    CONSTRAINT fk_estudiantes_carrera FOREIGN KEY (carrera_id) REFERENCES carreras (id),
    CONSTRAINT fk_estudiantes_periodo FOREIGN KEY (periodo_ingreso_id) REFERENCES periodos (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Días como SET: en contexto numérico es una máscara de bits, así (dias1 & dias2) <> 0 detecta días en común
CREATE TABLE IF NOT EXISTS secciones (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    materia_id     BIGINT NOT NULL,
    periodo_id     BIGINT NOT NULL,
    docente_id     BIGINT NULL,
    numero         VARCHAR(4) NOT NULL DEFAULT '01',
    modalidad      ENUM('PRESENCIAL','VIRTUAL','HIBRIDA') NOT NULL DEFAULT 'PRESENCIAL',
    recinto_id     BIGINT NULL COMMENT 'sige_campus.recintos.id',
    recinto_nombre VARCHAR(120) NULL,
    aula_id        BIGINT NULL COMMENT 'sige_campus.aulas.id',
    aula_nombre    VARCHAR(120) NULL,
    dias           SET('LU','MA','MI','JU','VI','SA') NOT NULL,
    hora_inicio    TIME NOT NULL,
    hora_fin       TIME NOT NULL,
    cupo           INT NOT NULL DEFAULT 30,
    estado         ENUM('ABIERTA','CERRADA','CANCELADA') NOT NULL DEFAULT 'ABIERTA',
    UNIQUE KEY uk_secciones_numero (materia_id, periodo_id, numero),
    KEY ix_secciones_periodo (periodo_id),
    KEY ix_secciones_docente (docente_id),
    CONSTRAINT fk_secciones_materia FOREIGN KEY (materia_id) REFERENCES materias (id),
    CONSTRAINT fk_secciones_periodo FOREIGN KEY (periodo_id) REFERENCES periodos (id),
    CONSTRAINT fk_secciones_docente FOREIGN KEY (docente_id) REFERENCES docentes (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inscripciones (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id     BIGINT NOT NULL,
    seccion_id        BIGINT NOT NULL,
    fecha_inscripcion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado            ENUM('INSCRITA','RETIRADA') NOT NULL DEFAULT 'INSCRITA',
    fecha_retiro      DATETIME NULL,
    UNIQUE KEY uk_inscripcion (estudiante_id, seccion_id),
    KEY ix_inscripciones_seccion (seccion_id),
    CONSTRAINT fk_inscripciones_estudiante FOREIGN KEY (estudiante_id) REFERENCES estudiantes (id),
    CONSTRAINT fk_inscripciones_seccion FOREIGN KEY (seccion_id) REFERENCES secciones (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Componentes: 1er parcial (25) + 2do parcial (25) + prácticas (20) + examen final (30) = 100
CREATE TABLE IF NOT EXISTS calificaciones (
    inscripcion_id  BIGINT PRIMARY KEY,
    primer_parcial  DECIMAL(5,2) NULL,
    segundo_parcial DECIMAL(5,2) NULL,
    practicas       DECIMAL(5,2) NULL,
    examen_final    DECIMAL(5,2) NULL,
    nota_final      DECIMAL(5,2) NULL,
    literal         CHAR(1) NULL,
    publicada       TINYINT(1) NOT NULL DEFAULT 0,
    actualizada_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_calificaciones_inscripcion FOREIGN KEY (inscripcion_id) REFERENCES inscripciones (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
