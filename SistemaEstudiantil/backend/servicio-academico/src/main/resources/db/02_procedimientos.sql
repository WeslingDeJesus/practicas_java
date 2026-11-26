-- =====================================================================
-- servicio-academico · base sige_academico · FUNCIONES, VISTAS Y PROCEDIMIENTOS
-- Errores de negocio: SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = ...
--   5400 datos no válidos · 5403 sin permiso · 5404 no existe · 5409 regla de negocio
-- Escala: A 90-100 · B 80-89 · C 70-79 · D 60-69 · F < 60. Se aprueba con 70.
-- Índice académico sobre 4.0: A=4, B=3, C=2, D=1, F=0 ponderado por créditos.
-- =====================================================================

DELIMITER $$

-- ---------------------------------------------------------------------
-- Funciones
-- ---------------------------------------------------------------------
DROP FUNCTION IF EXISTS fn_literal $$
CREATE FUNCTION fn_literal(p_nota DECIMAL(5,2)) RETURNS CHAR(1)
DETERMINISTIC NO SQL
BEGIN
    RETURN CASE
        WHEN p_nota IS NULL THEN NULL
        WHEN p_nota >= 90 THEN 'A'
        WHEN p_nota >= 80 THEN 'B'
        WHEN p_nota >= 70 THEN 'C'
        WHEN p_nota >= 60 THEN 'D'
        ELSE 'F' END;
END $$

DROP FUNCTION IF EXISTS fn_puntos $$
CREATE FUNCTION fn_puntos(p_literal CHAR(1)) RETURNS INT
DETERMINISTIC NO SQL
BEGIN
    RETURN CASE p_literal WHEN 'A' THEN 4 WHEN 'B' THEN 3 WHEN 'C' THEN 2 WHEN 'D' THEN 1 ELSE 0 END;
END $$

-- 'LU,MI' -> máscara de bits igual a la del SET de secciones.dias (LU=1, MA=2, MI=4, JU=8, VI=16, SA=32)
DROP FUNCTION IF EXISTS fn_dias_mascara $$
CREATE FUNCTION fn_dias_mascara(p_dias VARCHAR(30)) RETURNS INT
DETERMINISTIC NO SQL
BEGIN
    RETURN (FIND_IN_SET('LU', p_dias) > 0) * 1 + (FIND_IN_SET('MA', p_dias) > 0) * 2
         + (FIND_IN_SET('MI', p_dias) > 0) * 4 + (FIND_IN_SET('JU', p_dias) > 0) * 8
         + (FIND_IN_SET('VI', p_dias) > 0) * 16 + (FIND_IN_SET('SA', p_dias) > 0) * 32;
END $$

-- 1 si el estudiante tiene la materia aprobada (calificación final publicada >= 70)
DROP FUNCTION IF EXISTS fn_materia_aprobada $$
CREATE FUNCTION fn_materia_aprobada(p_estudiante_id BIGINT, p_materia_id BIGINT) RETURNS TINYINT
READS SQL DATA
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM inscripciones i
        JOIN secciones s ON s.id = i.seccion_id
        JOIN calificaciones c ON c.inscripcion_id = i.id
        WHERE i.estudiante_id = p_estudiante_id AND s.materia_id = p_materia_id
          AND i.estado = 'INSCRITA' AND c.publicada = 1 AND c.nota_final >= 70);
END $$

-- 1 si el estudiante está cursando la materia en otro período abierto (sin nota final todavía)
DROP FUNCTION IF EXISTS fn_materia_en_curso $$
CREATE FUNCTION fn_materia_en_curso(p_estudiante_id BIGINT, p_materia_id BIGINT, p_excepto_periodo BIGINT) RETURNS TINYINT
READS SQL DATA
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM inscripciones i
        JOIN secciones s ON s.id = i.seccion_id
        JOIN periodos p ON p.id = s.periodo_id
        LEFT JOIN calificaciones c ON c.inscripcion_id = i.id
        WHERE i.estudiante_id = p_estudiante_id AND s.materia_id = p_materia_id AND i.estado = 'INSCRITA'
          AND p.estado IN ('INSCRIPCION', 'EN_CURSO') AND s.periodo_id <> IFNULL(p_excepto_periodo, 0)
          AND (c.nota_final IS NULL OR c.publicada = 0));
END $$

-- ---------------------------------------------------------------------
-- Vistas (alias en camelCase = nombres del JSON)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_carreras AS
SELECT c.id, c.codigo, c.nombre, c.facultad, c.titulo,
       c.creditos_totales  AS creditosTotales,
       c.duracion_periodos AS duracionPeriodos,
       c.descripcion, c.activa,
       (SELECT COUNT(*) FROM pensum pe WHERE pe.carrera_id = c.id) AS materias,
       (SELECT IFNULL(SUM(m.creditos), 0) FROM pensum pe JOIN materias m ON m.id = pe.materia_id
         WHERE pe.carrera_id = c.id) AS creditosPensum,
       (SELECT COUNT(*) FROM estudiantes e WHERE e.carrera_id = c.id AND e.estado = 'ACTIVO') AS estudiantesActivos
FROM carreras c $$

CREATE OR REPLACE VIEW v_materias AS
SELECT m.id, m.codigo, m.nombre, m.creditos,
       m.horas_teoricas  AS horasTeoricas,
       m.horas_practicas AS horasPracticas,
       m.descripcion, m.activa,
       (SELECT GROUP_CONCAT(r.codigo ORDER BY r.codigo SEPARATOR ', ')
          FROM prerrequisitos pr JOIN materias r ON r.id = pr.prerrequisito_id
         WHERE pr.materia_id = m.id) AS prerrequisitos,
       (SELECT COUNT(*) FROM pensum pe WHERE pe.materia_id = m.id) AS enCarreras
FROM materias m $$

CREATE OR REPLACE VIEW v_periodos AS
SELECT p.id, p.codigo, p.nombre,
       p.fecha_inicio        AS fechaInicio,
       p.fecha_fin           AS fechaFin,
       p.inicio_inscripcion  AS inicioInscripcion,
       p.fin_inscripcion     AS finInscripcion,
       p.fecha_limite_retiro AS fechaLimiteRetiro,
       p.estado, p.actual,
       p.max_creditos        AS maxCreditos,
       (SELECT COUNT(*) FROM secciones s WHERE s.periodo_id = p.id) AS secciones,
       (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
         WHERE s.periodo_id = p.id AND i.estado = 'INSCRITA') AS inscripciones
FROM periodos p $$

CREATE OR REPLACE VIEW v_docentes AS
SELECT d.id, d.codigo, d.cedula, d.nombres, d.apellidos,
       CONCAT(d.nombres, ' ', d.apellidos) AS nombreCompleto,
       d.email, d.telefono, d.especialidad,
       d.grado_academico AS gradoAcademico,
       d.activo,
       d.creado_en AS creadoEn
FROM docentes d $$

CREATE OR REPLACE VIEW v_estudiantes AS
SELECT e.id, e.matricula, e.cedula, e.nombres, e.apellidos,
       CONCAT(e.nombres, ' ', e.apellidos) AS nombreCompleto,
       e.fecha_nacimiento AS fechaNacimiento,
       e.sexo, e.email, e.telefono, e.direccion,
       e.carrera_id AS carreraId, c.codigo AS carreraCodigo, c.nombre AS carreraNombre,
       e.recinto_id AS recintoId, e.recinto_nombre AS recintoNombre,
       e.periodo_ingreso_id AS periodoIngresoId, p.codigo AS periodoIngreso,
       e.estado,
       e.creado_en AS creadoEn
FROM estudiantes e
JOIN carreras c ON c.id = e.carrera_id
LEFT JOIN periodos p ON p.id = e.periodo_ingreso_id $$

CREATE OR REPLACE VIEW v_secciones AS
SELECT s.id,
       s.materia_id AS materiaId, m.codigo AS materiaCodigo, m.nombre AS materiaNombre, m.creditos,
       s.periodo_id AS periodoId, p.codigo AS periodoCodigo, p.estado AS periodoEstado,
       s.docente_id AS docenteId, CONCAT(d.nombres, ' ', d.apellidos) AS docenteNombre,
       s.numero, s.modalidad,
       s.recinto_id AS recintoId, s.recinto_nombre AS recintoNombre,
       s.aula_id AS aulaId, s.aula_nombre AS aulaNombre,
       s.dias,
       s.hora_inicio AS horaInicio, s.hora_fin AS horaFin,
       s.cupo, s.estado,
       (SELECT COUNT(*) FROM inscripciones i WHERE i.seccion_id = s.id AND i.estado = 'INSCRITA') AS inscritos
FROM secciones s
JOIN materias m ON m.id = s.materia_id
JOIN periodos p ON p.id = s.periodo_id
LEFT JOIN docentes d ON d.id = s.docente_id $$

-- =====================================================================
-- CARRERAS Y PENSUM
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_carrera_listar $$
CREATE PROCEDURE sp_carrera_listar(IN p_buscar VARCHAR(80))
BEGIN
    SELECT * FROM v_carreras
    WHERE p_buscar IS NULL OR p_buscar = ''
       OR codigo LIKE CONCAT('%', p_buscar, '%') OR nombre LIKE CONCAT('%', p_buscar, '%')
       OR facultad LIKE CONCAT('%', p_buscar, '%')
    ORDER BY activa DESC, nombre;
END $$

DROP PROCEDURE IF EXISTS sp_carrera_obtener $$
CREATE PROCEDURE sp_carrera_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_carreras WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_carrera_crear $$
CREATE PROCEDURE sp_carrera_crear(
    IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(120), IN p_facultad VARCHAR(120), IN p_titulo VARCHAR(150),
    IN p_creditos_totales INT, IN p_duracion_periodos INT, IN p_descripcion TEXT, IN p_activa TINYINT)
BEGIN
    IF EXISTS (SELECT 1 FROM carreras WHERE codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe una carrera con ese código';
    END IF;
    INSERT INTO carreras (codigo, nombre, facultad, titulo, creditos_totales, duracion_periodos, descripcion, activa)
    VALUES (UPPER(p_codigo), p_nombre, p_facultad, NULLIF(p_titulo, ''), IFNULL(p_creditos_totales, 0),
            IFNULL(p_duracion_periodos, 12), NULLIF(p_descripcion, ''), IFNULL(p_activa, 1));
    SELECT * FROM v_carreras WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_carrera_actualizar $$
CREATE PROCEDURE sp_carrera_actualizar(
    IN p_id BIGINT, IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(120), IN p_facultad VARCHAR(120), IN p_titulo VARCHAR(150),
    IN p_creditos_totales INT, IN p_duracion_periodos INT, IN p_descripcion TEXT, IN p_activa TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM carreras WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La carrera no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM carreras WHERE codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otra carrera con ese código';
    END IF;
    UPDATE carreras
    SET codigo = UPPER(p_codigo), nombre = p_nombre, facultad = p_facultad, titulo = NULLIF(p_titulo, ''),
        creditos_totales = IFNULL(p_creditos_totales, 0), duracion_periodos = IFNULL(p_duracion_periodos, 12),
        descripcion = NULLIF(p_descripcion, ''), activa = IFNULL(p_activa, 1)
    WHERE id = p_id;
    SELECT * FROM v_carreras WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_carrera_eliminar $$
CREATE PROCEDURE sp_carrera_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM carreras WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La carrera no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM estudiantes WHERE carrera_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La carrera tiene estudiantes: desactívala en lugar de eliminarla';
    END IF;
    DELETE FROM carreras WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_pensum_listar $$
CREATE PROCEDURE sp_pensum_listar(IN p_carrera_id BIGINT)
BEGIN
    SELECT pe.carrera_id AS carreraId, pe.periodo_sugerido AS periodoSugerido,
           m.id AS materiaId, m.codigo, m.nombre, m.creditos, m.horas_teoricas AS horasTeoricas,
           m.horas_practicas AS horasPracticas, vm.prerrequisitos
    FROM pensum pe
    JOIN materias m ON m.id = pe.materia_id
    JOIN v_materias vm ON vm.id = m.id
    WHERE pe.carrera_id = p_carrera_id
    ORDER BY pe.periodo_sugerido, m.codigo;
END $$

DROP PROCEDURE IF EXISTS sp_pensum_agregar $$
CREATE PROCEDURE sp_pensum_agregar(IN p_carrera_id BIGINT, IN p_materia_id BIGINT, IN p_periodo_sugerido INT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM carreras WHERE id = p_carrera_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La carrera no existe';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM materias WHERE id = p_materia_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La materia no existe';
    END IF;
    IF p_periodo_sugerido IS NULL OR p_periodo_sugerido < 1 OR p_periodo_sugerido > 20 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El período sugerido debe estar entre 1 y 20';
    END IF;
    INSERT INTO pensum (carrera_id, materia_id, periodo_sugerido)
    VALUES (p_carrera_id, p_materia_id, p_periodo_sugerido)
    ON DUPLICATE KEY UPDATE periodo_sugerido = p_periodo_sugerido;
    CALL sp_pensum_listar(p_carrera_id);
END $$

DROP PROCEDURE IF EXISTS sp_pensum_quitar $$
CREATE PROCEDURE sp_pensum_quitar(IN p_carrera_id BIGINT, IN p_materia_id BIGINT)
BEGIN
    DELETE FROM pensum WHERE carrera_id = p_carrera_id AND materia_id = p_materia_id;
END $$

-- =====================================================================
-- MATERIAS Y PRERREQUISITOS
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_materia_listar $$
CREATE PROCEDURE sp_materia_listar(IN p_buscar VARCHAR(80), IN p_carrera_id BIGINT)
BEGIN
    SELECT vm.*
    FROM v_materias vm
    WHERE (p_buscar IS NULL OR p_buscar = '' OR vm.codigo LIKE CONCAT('%', p_buscar, '%')
           OR vm.nombre LIKE CONCAT('%', p_buscar, '%'))
      AND (p_carrera_id IS NULL OR EXISTS (SELECT 1 FROM pensum pe WHERE pe.materia_id = vm.id AND pe.carrera_id = p_carrera_id))
    ORDER BY vm.codigo;
END $$

DROP PROCEDURE IF EXISTS sp_materia_obtener $$
CREATE PROCEDURE sp_materia_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_materias WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_materia_crear $$
CREATE PROCEDURE sp_materia_crear(
    IN p_codigo VARCHAR(12), IN p_nombre VARCHAR(120), IN p_creditos INT, IN p_horas_teoricas INT,
    IN p_horas_practicas INT, IN p_descripcion TEXT, IN p_activa TINYINT)
BEGIN
    IF EXISTS (SELECT 1 FROM materias WHERE codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe una materia con ese código';
    END IF;
    INSERT INTO materias (codigo, nombre, creditos, horas_teoricas, horas_practicas, descripcion, activa)
    VALUES (UPPER(p_codigo), p_nombre, p_creditos, IFNULL(p_horas_teoricas, 0), IFNULL(p_horas_practicas, 0),
            NULLIF(p_descripcion, ''), IFNULL(p_activa, 1));
    SELECT * FROM v_materias WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_materia_actualizar $$
CREATE PROCEDURE sp_materia_actualizar(
    IN p_id BIGINT, IN p_codigo VARCHAR(12), IN p_nombre VARCHAR(120), IN p_creditos INT, IN p_horas_teoricas INT,
    IN p_horas_practicas INT, IN p_descripcion TEXT, IN p_activa TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM materias WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La materia no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM materias WHERE codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otra materia con ese código';
    END IF;
    UPDATE materias
    SET codigo = UPPER(p_codigo), nombre = p_nombre, creditos = p_creditos,
        horas_teoricas = IFNULL(p_horas_teoricas, 0), horas_practicas = IFNULL(p_horas_practicas, 0),
        descripcion = NULLIF(p_descripcion, ''), activa = IFNULL(p_activa, 1)
    WHERE id = p_id;
    SELECT * FROM v_materias WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_materia_eliminar $$
CREATE PROCEDURE sp_materia_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM materias WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La materia no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM secciones WHERE materia_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La materia tiene secciones: desactívala en lugar de eliminarla';
    END IF;
    DELETE FROM pensum WHERE materia_id = p_id;
    DELETE FROM materias WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_prerrequisito_listar $$
CREATE PROCEDURE sp_prerrequisito_listar(IN p_materia_id BIGINT)
BEGIN
    SELECT m.id, m.codigo, m.nombre, m.creditos
    FROM prerrequisitos pr
    JOIN materias m ON m.id = pr.prerrequisito_id
    WHERE pr.materia_id = p_materia_id
    ORDER BY m.codigo;
END $$

DROP PROCEDURE IF EXISTS sp_prerrequisito_agregar $$
CREATE PROCEDURE sp_prerrequisito_agregar(IN p_materia_id BIGINT, IN p_prerrequisito_id BIGINT)
BEGIN
    IF p_materia_id = p_prerrequisito_id THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Una materia no puede ser prerrequisito de sí misma';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM materias WHERE id = p_materia_id)
       OR NOT EXISTS (SELECT 1 FROM materias WHERE id = p_prerrequisito_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La materia no existe';
    END IF;
    -- Evita ciclos: el nuevo prerrequisito no puede depender (directa o indirectamente) de la materia
    IF EXISTS (
        WITH RECURSIVE cadena (id) AS (
            SELECT prerrequisito_id FROM prerrequisitos WHERE materia_id = p_prerrequisito_id
            UNION
            SELECT pr.prerrequisito_id FROM prerrequisitos pr JOIN cadena c ON pr.materia_id = c.id)
        SELECT 1 FROM cadena WHERE id = p_materia_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ese prerrequisito crearía un ciclo entre materias';
    END IF;
    INSERT IGNORE INTO prerrequisitos (materia_id, prerrequisito_id) VALUES (p_materia_id, p_prerrequisito_id);
    CALL sp_prerrequisito_listar(p_materia_id);
END $$

DROP PROCEDURE IF EXISTS sp_prerrequisito_quitar $$
CREATE PROCEDURE sp_prerrequisito_quitar(IN p_materia_id BIGINT, IN p_prerrequisito_id BIGINT)
BEGIN
    DELETE FROM prerrequisitos WHERE materia_id = p_materia_id AND prerrequisito_id = p_prerrequisito_id;
END $$

-- =====================================================================
-- PERÍODOS ACADÉMICOS
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_periodo_listar $$
CREATE PROCEDURE sp_periodo_listar()
BEGIN
    SELECT * FROM v_periodos ORDER BY fechaInicio DESC;
END $$

DROP PROCEDURE IF EXISTS sp_periodo_obtener $$
CREATE PROCEDURE sp_periodo_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_periodos WHERE id = p_id;
END $$

-- Período en curso (marcado como actual)
DROP PROCEDURE IF EXISTS sp_periodo_actual $$
CREATE PROCEDURE sp_periodo_actual()
BEGIN
    SELECT * FROM v_periodos WHERE actual = 1 LIMIT 1;
END $$

-- Período con la inscripción abierta (el más próximo)
DROP PROCEDURE IF EXISTS sp_periodo_inscripcion $$
CREATE PROCEDURE sp_periodo_inscripcion()
BEGIN
    SELECT * FROM v_periodos WHERE estado = 'INSCRIPCION' ORDER BY fechaInicio LIMIT 1;
END $$

DROP PROCEDURE IF EXISTS sp_periodo_validar $$
CREATE PROCEDURE sp_periodo_validar(
    IN p_fecha_inicio DATE, IN p_fecha_fin DATE, IN p_inicio_inscripcion DATE, IN p_fin_inscripcion DATE,
    IN p_fecha_limite_retiro DATE, IN p_max_creditos INT)
BEGIN
    IF p_fecha_fin <= p_fecha_inicio THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha de fin debe ser posterior a la de inicio';
    END IF;
    IF p_inicio_inscripcion IS NOT NULL AND p_fin_inscripcion IS NOT NULL AND p_fin_inscripcion < p_inicio_inscripcion THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El cierre de inscripción no puede ser anterior a su apertura';
    END IF;
    IF p_fecha_limite_retiro IS NOT NULL AND (p_fecha_limite_retiro < p_fecha_inicio OR p_fecha_limite_retiro > p_fecha_fin) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha límite de retiro debe estar dentro del período';
    END IF;
    IF p_max_creditos IS NOT NULL AND (p_max_creditos < 1 OR p_max_creditos > 40) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El máximo de créditos debe estar entre 1 y 40';
    END IF;
END $$

DROP PROCEDURE IF EXISTS sp_periodo_crear $$
CREATE PROCEDURE sp_periodo_crear(
    IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(60), IN p_fecha_inicio DATE, IN p_fecha_fin DATE,
    IN p_inicio_inscripcion DATE, IN p_fin_inscripcion DATE, IN p_fecha_limite_retiro DATE,
    IN p_estado VARCHAR(20), IN p_max_creditos INT)
BEGIN
    CALL sp_periodo_validar(p_fecha_inicio, p_fecha_fin, p_inicio_inscripcion, p_fin_inscripcion, p_fecha_limite_retiro, p_max_creditos);
    IF EXISTS (SELECT 1 FROM periodos WHERE codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un período con ese código';
    END IF;
    INSERT INTO periodos (codigo, nombre, fecha_inicio, fecha_fin, inicio_inscripcion, fin_inscripcion,
                          fecha_limite_retiro, estado, max_creditos)
    VALUES (p_codigo, p_nombre, p_fecha_inicio, p_fecha_fin, p_inicio_inscripcion, p_fin_inscripcion,
            p_fecha_limite_retiro, IFNULL(p_estado, 'PLANIFICADO'), IFNULL(p_max_creditos, 24));
    SELECT * FROM v_periodos WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_periodo_actualizar $$
CREATE PROCEDURE sp_periodo_actualizar(
    IN p_id BIGINT, IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(60), IN p_fecha_inicio DATE, IN p_fecha_fin DATE,
    IN p_inicio_inscripcion DATE, IN p_fin_inscripcion DATE, IN p_fecha_limite_retiro DATE,
    IN p_estado VARCHAR(20), IN p_max_creditos INT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM periodos WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El período no existe';
    END IF;
    CALL sp_periodo_validar(p_fecha_inicio, p_fecha_fin, p_inicio_inscripcion, p_fin_inscripcion, p_fecha_limite_retiro, p_max_creditos);
    IF EXISTS (SELECT 1 FROM periodos WHERE codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otro período con ese código';
    END IF;
    UPDATE periodos
    SET codigo = p_codigo, nombre = p_nombre, fecha_inicio = p_fecha_inicio, fecha_fin = p_fecha_fin,
        inicio_inscripcion = p_inicio_inscripcion, fin_inscripcion = p_fin_inscripcion,
        fecha_limite_retiro = p_fecha_limite_retiro, estado = IFNULL(p_estado, estado),
        max_creditos = IFNULL(p_max_creditos, max_creditos)
    WHERE id = p_id;
    SELECT * FROM v_periodos WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_periodo_eliminar $$
CREATE PROCEDURE sp_periodo_eliminar(IN p_id BIGINT)
BEGIN
    IF EXISTS (SELECT 1 FROM secciones WHERE periodo_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El período tiene secciones y no se puede eliminar';
    END IF;
    UPDATE estudiantes SET periodo_ingreso_id = NULL WHERE periodo_ingreso_id = p_id;
    DELETE FROM periodos WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_periodo_marcar_actual $$
CREATE PROCEDURE sp_periodo_marcar_actual(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM periodos WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El período no existe';
    END IF;
    UPDATE periodos SET actual = (id = p_id);
    SELECT * FROM v_periodos WHERE id = p_id;
END $$

-- =====================================================================
-- DOCENTES
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_docente_listar $$
CREATE PROCEDURE sp_docente_listar(IN p_buscar VARCHAR(80), IN p_solo_activos TINYINT)
BEGIN
    SELECT vd.*,
           (SELECT COUNT(*) FROM secciones s JOIN periodos p ON p.id = s.periodo_id
             WHERE s.docente_id = vd.id AND p.actual = 1) AS seccionesActuales
    FROM v_docentes vd
    WHERE (p_solo_activos IS NULL OR p_solo_activos = 0 OR vd.activo = 1)
      AND (p_buscar IS NULL OR p_buscar = '' OR vd.nombreCompleto LIKE CONCAT('%', p_buscar, '%')
           OR vd.codigo LIKE CONCAT('%', p_buscar, '%') OR vd.especialidad LIKE CONCAT('%', p_buscar, '%')
           OR vd.cedula LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY vd.activo DESC, vd.apellidos, vd.nombres;
END $$

DROP PROCEDURE IF EXISTS sp_docente_obtener $$
CREATE PROCEDURE sp_docente_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_docentes WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_docente_crear $$
CREATE PROCEDURE sp_docente_crear(
    IN p_codigo VARCHAR(10), IN p_cedula VARCHAR(13), IN p_nombres VARCHAR(60), IN p_apellidos VARCHAR(60),
    IN p_email VARCHAR(120), IN p_telefono VARCHAR(20), IN p_especialidad VARCHAR(120),
    IN p_grado_academico VARCHAR(60), IN p_activo TINYINT)
BEGIN
    DECLARE v_codigo VARCHAR(10) DEFAULT NULLIF(TRIM(p_codigo), '');
    IF v_codigo IS NULL THEN
        SELECT CONCAT('D-', LPAD(IFNULL(MAX(CAST(SUBSTRING(codigo, 3) AS UNSIGNED)), 0) + 1, 3, '0'))
        INTO v_codigo FROM docentes WHERE codigo REGEXP '^D-[0-9]+$';
    END IF;
    IF EXISTS (SELECT 1 FROM docentes WHERE codigo = v_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un docente con ese código';
    END IF;
    IF NULLIF(p_cedula, '') IS NOT NULL AND EXISTS (SELECT 1 FROM docentes WHERE cedula = p_cedula) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un docente con esa cédula';
    END IF;
    INSERT INTO docentes (codigo, cedula, nombres, apellidos, email, telefono, especialidad, grado_academico, activo)
    VALUES (v_codigo, NULLIF(p_cedula, ''), p_nombres, p_apellidos, NULLIF(p_email, ''), NULLIF(p_telefono, ''),
            NULLIF(p_especialidad, ''), NULLIF(p_grado_academico, ''), IFNULL(p_activo, 1));
    SELECT * FROM v_docentes WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_docente_actualizar $$
CREATE PROCEDURE sp_docente_actualizar(
    IN p_id BIGINT, IN p_cedula VARCHAR(13), IN p_nombres VARCHAR(60), IN p_apellidos VARCHAR(60),
    IN p_email VARCHAR(120), IN p_telefono VARCHAR(20), IN p_especialidad VARCHAR(120),
    IN p_grado_academico VARCHAR(60), IN p_activo TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM docentes WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El docente no existe';
    END IF;
    IF NULLIF(p_cedula, '') IS NOT NULL AND EXISTS (SELECT 1 FROM docentes WHERE cedula = p_cedula AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otro docente con esa cédula';
    END IF;
    UPDATE docentes
    SET cedula = NULLIF(p_cedula, ''), nombres = p_nombres, apellidos = p_apellidos, email = NULLIF(p_email, ''),
        telefono = NULLIF(p_telefono, ''), especialidad = NULLIF(p_especialidad, ''),
        grado_academico = NULLIF(p_grado_academico, ''), activo = IFNULL(p_activo, 1)
    WHERE id = p_id;
    SELECT * FROM v_docentes WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_docente_eliminar $$
CREATE PROCEDURE sp_docente_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM docentes WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El docente no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM secciones WHERE docente_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El docente tiene secciones asignadas: desactívalo en lugar de eliminarlo';
    END IF;
    DELETE FROM docentes WHERE id = p_id;
END $$

-- =====================================================================
-- ESTUDIANTES
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_estudiante_listar $$
CREATE PROCEDURE sp_estudiante_listar(IN p_buscar VARCHAR(80), IN p_carrera_id BIGINT, IN p_estado VARCHAR(20))
BEGIN
    SELECT *
    FROM v_estudiantes
    WHERE (p_carrera_id IS NULL OR carreraId = p_carrera_id)
      AND (p_estado IS NULL OR p_estado = '' OR estado = p_estado)
      AND (p_buscar IS NULL OR p_buscar = '' OR nombreCompleto LIKE CONCAT('%', p_buscar, '%')
           OR matricula LIKE CONCAT('%', p_buscar, '%') OR cedula LIKE CONCAT('%', p_buscar, '%')
           OR email LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY apellidos, nombres;
END $$

DROP PROCEDURE IF EXISTS sp_estudiante_obtener $$
CREATE PROCEDURE sp_estudiante_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_estudiantes WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_estudiante_validar $$
CREATE PROCEDURE sp_estudiante_validar(IN p_id BIGINT, IN p_cedula VARCHAR(13), IN p_carrera_id BIGINT, IN p_fecha_nacimiento DATE)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM carreras WHERE id = p_carrera_id AND activa = 1) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La carrera no existe o no está activa';
    END IF;
    IF NULLIF(p_cedula, '') IS NOT NULL
       AND EXISTS (SELECT 1 FROM estudiantes WHERE cedula = p_cedula AND id <> IFNULL(p_id, 0)) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un estudiante con esa cédula';
    END IF;
    IF p_fecha_nacimiento IS NOT NULL AND TIMESTAMPDIFF(YEAR, p_fecha_nacimiento, CURDATE()) < 14 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha de nacimiento no es válida (mínimo 14 años)';
    END IF;
END $$

DROP PROCEDURE IF EXISTS sp_estudiante_crear $$
CREATE PROCEDURE sp_estudiante_crear(
    IN p_matricula VARCHAR(12), IN p_cedula VARCHAR(13), IN p_nombres VARCHAR(60), IN p_apellidos VARCHAR(60),
    IN p_fecha_nacimiento DATE, IN p_sexo CHAR(1), IN p_email VARCHAR(120), IN p_telefono VARCHAR(20),
    IN p_direccion VARCHAR(200), IN p_carrera_id BIGINT, IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120),
    IN p_periodo_ingreso_id BIGINT, IN p_estado VARCHAR(20))
BEGIN
    DECLARE v_matricula VARCHAR(12) DEFAULT NULLIF(TRIM(p_matricula), '');
    CALL sp_estudiante_validar(NULL, p_cedula, p_carrera_id, p_fecha_nacimiento);
    -- Matrícula automática: año en curso + secuencia global de 4 dígitos (2026-0113)
    IF v_matricula IS NULL THEN
        SELECT CONCAT(YEAR(CURDATE()), '-', LPAD(IFNULL(MAX(CAST(SUBSTRING_INDEX(matricula, '-', -1) AS UNSIGNED)), 0) + 1, 4, '0'))
        INTO v_matricula FROM estudiantes WHERE matricula REGEXP '^[0-9]{4}-[0-9]{4}$';
    END IF;
    IF EXISTS (SELECT 1 FROM estudiantes WHERE matricula = v_matricula) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un estudiante con esa matrícula';
    END IF;
    INSERT INTO estudiantes (matricula, cedula, nombres, apellidos, fecha_nacimiento, sexo, email, telefono, direccion,
                             carrera_id, recinto_id, recinto_nombre, periodo_ingreso_id, estado)
    VALUES (v_matricula, NULLIF(p_cedula, ''), p_nombres, p_apellidos, p_fecha_nacimiento, NULLIF(p_sexo, ''),
            NULLIF(p_email, ''), NULLIF(p_telefono, ''), NULLIF(p_direccion, ''), p_carrera_id, p_recinto_id,
            p_recinto_nombre,
            IFNULL(p_periodo_ingreso_id, (SELECT id FROM periodos WHERE actual = 1 LIMIT 1)),
            IFNULL(p_estado, 'ACTIVO'));
    SELECT * FROM v_estudiantes WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_estudiante_actualizar $$
CREATE PROCEDURE sp_estudiante_actualizar(
    IN p_id BIGINT, IN p_cedula VARCHAR(13), IN p_nombres VARCHAR(60), IN p_apellidos VARCHAR(60),
    IN p_fecha_nacimiento DATE, IN p_sexo CHAR(1), IN p_email VARCHAR(120), IN p_telefono VARCHAR(20),
    IN p_direccion VARCHAR(200), IN p_carrera_id BIGINT, IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120),
    IN p_periodo_ingreso_id BIGINT, IN p_estado VARCHAR(20))
BEGIN
    IF NOT EXISTS (SELECT 1 FROM estudiantes WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El estudiante no existe';
    END IF;
    CALL sp_estudiante_validar(p_id, p_cedula, p_carrera_id, p_fecha_nacimiento);
    UPDATE estudiantes
    SET cedula = NULLIF(p_cedula, ''), nombres = p_nombres, apellidos = p_apellidos,
        fecha_nacimiento = p_fecha_nacimiento, sexo = NULLIF(p_sexo, ''), email = NULLIF(p_email, ''),
        telefono = NULLIF(p_telefono, ''), direccion = NULLIF(p_direccion, ''), carrera_id = p_carrera_id,
        recinto_id = p_recinto_id, recinto_nombre = p_recinto_nombre,
        periodo_ingreso_id = p_periodo_ingreso_id, estado = IFNULL(p_estado, estado)
    WHERE id = p_id;
    SELECT * FROM v_estudiantes WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_estudiante_eliminar $$
CREATE PROCEDURE sp_estudiante_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM estudiantes WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El estudiante no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM inscripciones WHERE estudiante_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El estudiante tiene historial académico: cambia su estado a Inactivo o Retirado';
    END IF;
    DELETE FROM estudiantes WHERE id = p_id;
END $$

-- =====================================================================
-- SECCIONES (oferta académica)
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_seccion_listar $$
CREATE PROCEDURE sp_seccion_listar(IN p_periodo_id BIGINT, IN p_materia_id BIGINT, IN p_docente_id BIGINT, IN p_buscar VARCHAR(80))
BEGIN
    SELECT vs.*, vs.cupo - vs.inscritos AS disponibles
    FROM v_secciones vs
    WHERE (p_periodo_id IS NULL OR vs.periodoId = p_periodo_id)
      AND (p_materia_id IS NULL OR vs.materiaId = p_materia_id)
      AND (p_docente_id IS NULL OR vs.docenteId = p_docente_id)
      AND (p_buscar IS NULL OR p_buscar = '' OR vs.materiaCodigo LIKE CONCAT('%', p_buscar, '%')
           OR vs.materiaNombre LIKE CONCAT('%', p_buscar, '%') OR vs.docenteNombre LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY vs.materiaCodigo, vs.numero;
END $$

DROP PROCEDURE IF EXISTS sp_seccion_obtener $$
CREATE PROCEDURE sp_seccion_obtener(IN p_id BIGINT)
BEGIN
    SELECT vs.*, vs.cupo - vs.inscritos AS disponibles FROM v_secciones vs WHERE vs.id = p_id;
END $$

-- Reglas comunes de crear/actualizar: horario coherente y sin choques del docente ni del aula
DROP PROCEDURE IF EXISTS sp_seccion_validar $$
CREATE PROCEDURE sp_seccion_validar(
    IN p_id BIGINT, IN p_materia_id BIGINT, IN p_periodo_id BIGINT, IN p_docente_id BIGINT, IN p_modalidad VARCHAR(12),
    IN p_aula_id BIGINT, IN p_dias VARCHAR(30), IN p_hora_inicio TIME, IN p_hora_fin TIME, IN p_cupo INT)
BEGIN
    DECLARE v_estado_periodo VARCHAR(20);
    DECLARE v_mascara INT DEFAULT fn_dias_mascara(p_dias);
    DECLARE v_choque VARCHAR(40);
    DECLARE v_msg VARCHAR(128);

    IF NOT EXISTS (SELECT 1 FROM materias WHERE id = p_materia_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La materia no existe';
    END IF;
    SELECT estado INTO v_estado_periodo FROM periodos WHERE id = p_periodo_id;
    IF v_estado_periodo IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El período no existe';
    END IF;
    IF v_estado_periodo = 'CERRADO' THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El período está cerrado: no admite cambios en secciones';
    END IF;
    IF p_docente_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM docentes WHERE id = p_docente_id AND activo = 1) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El docente no existe o está inactivo';
    END IF;
    IF v_mascara = 0 OR BIT_COUNT(v_mascara) <> (LENGTH(p_dias) - LENGTH(REPLACE(p_dias, ',', '')) + 1) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Días no válidos: usa LU, MA, MI, JU, VI o SA separados por coma';
    END IF;
    IF p_hora_fin <= p_hora_inicio THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La hora de fin debe ser posterior a la de inicio';
    END IF;
    IF p_cupo IS NULL OR p_cupo < 1 OR p_cupo > 200 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El cupo debe estar entre 1 y 200';
    END IF;
    IF p_modalidad <> 'VIRTUAL' AND p_aula_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Las secciones presenciales o híbridas necesitan un aula';
    END IF;

    IF p_docente_id IS NOT NULL THEN
        SELECT CONCAT(m.codigo, '-', s.numero) INTO v_choque
        FROM secciones s JOIN materias m ON m.id = s.materia_id
        WHERE s.periodo_id = p_periodo_id AND s.docente_id = p_docente_id AND s.id <> IFNULL(p_id, 0)
          AND s.estado <> 'CANCELADA' AND ((s.dias + 0) & v_mascara) <> 0
          AND s.hora_inicio < p_hora_fin AND p_hora_inicio < s.hora_fin
        LIMIT 1;
        IF v_choque IS NOT NULL THEN
            SET v_msg = CONCAT('El docente ya tiene clase en ese horario (', v_choque, ')');
            SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
        END IF;
    END IF;

    IF p_aula_id IS NOT NULL AND p_modalidad <> 'VIRTUAL' THEN
        SELECT CONCAT(m.codigo, '-', s.numero) INTO v_choque
        FROM secciones s JOIN materias m ON m.id = s.materia_id
        WHERE s.periodo_id = p_periodo_id AND s.aula_id = p_aula_id AND s.id <> IFNULL(p_id, 0)
          AND s.estado <> 'CANCELADA' AND s.modalidad <> 'VIRTUAL' AND ((s.dias + 0) & v_mascara) <> 0
          AND s.hora_inicio < p_hora_fin AND p_hora_inicio < s.hora_fin
        LIMIT 1;
        IF v_choque IS NOT NULL THEN
            SET v_msg = CONCAT('El aula está ocupada en ese horario (', v_choque, ')');
            SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
        END IF;
    END IF;
END $$

DROP PROCEDURE IF EXISTS sp_seccion_crear $$
CREATE PROCEDURE sp_seccion_crear(
    IN p_materia_id BIGINT, IN p_periodo_id BIGINT, IN p_docente_id BIGINT, IN p_numero VARCHAR(4), IN p_modalidad VARCHAR(12),
    IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120), IN p_aula_id BIGINT, IN p_aula_nombre VARCHAR(120),
    IN p_dias VARCHAR(30), IN p_hora_inicio TIME, IN p_hora_fin TIME, IN p_cupo INT, IN p_estado VARCHAR(12))
BEGIN
    DECLARE v_numero VARCHAR(4) DEFAULT NULLIF(TRIM(p_numero), '');
    DECLARE v_modalidad VARCHAR(12) DEFAULT IFNULL(p_modalidad, 'PRESENCIAL');
    CALL sp_seccion_validar(NULL, p_materia_id, p_periodo_id, p_docente_id, v_modalidad, p_aula_id, p_dias,
                            p_hora_inicio, p_hora_fin, p_cupo);
    IF v_numero IS NULL THEN
        SELECT LPAD(IFNULL(MAX(CAST(numero AS UNSIGNED)), 0) + 1, 2, '0') INTO v_numero
        FROM secciones WHERE materia_id = p_materia_id AND periodo_id = p_periodo_id AND numero REGEXP '^[0-9]+$';
    END IF;
    IF EXISTS (SELECT 1 FROM secciones WHERE materia_id = p_materia_id AND periodo_id = p_periodo_id AND numero = v_numero) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe una sección con ese número para la materia en el período';
    END IF;
    INSERT INTO secciones (materia_id, periodo_id, docente_id, numero, modalidad, recinto_id, recinto_nombre,
                           aula_id, aula_nombre, dias, hora_inicio, hora_fin, cupo, estado)
    VALUES (p_materia_id, p_periodo_id, p_docente_id, v_numero, v_modalidad, p_recinto_id, p_recinto_nombre,
            IF(v_modalidad = 'VIRTUAL', NULL, p_aula_id), IF(v_modalidad = 'VIRTUAL', NULL, p_aula_nombre),
            p_dias, p_hora_inicio, p_hora_fin, p_cupo, IFNULL(p_estado, 'ABIERTA'));
    CALL sp_seccion_obtener(LAST_INSERT_ID());
END $$

DROP PROCEDURE IF EXISTS sp_seccion_actualizar $$
CREATE PROCEDURE sp_seccion_actualizar(
    IN p_id BIGINT, IN p_materia_id BIGINT, IN p_periodo_id BIGINT, IN p_docente_id BIGINT, IN p_numero VARCHAR(4),
    IN p_modalidad VARCHAR(12), IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120), IN p_aula_id BIGINT,
    IN p_aula_nombre VARCHAR(120), IN p_dias VARCHAR(30), IN p_hora_inicio TIME, IN p_hora_fin TIME, IN p_cupo INT,
    IN p_estado VARCHAR(12))
BEGIN
    DECLARE v_materia BIGINT;
    DECLARE v_periodo BIGINT;
    DECLARE v_inscritos INT;
    DECLARE v_msg VARCHAR(128);
    DECLARE v_modalidad VARCHAR(12) DEFAULT IFNULL(p_modalidad, 'PRESENCIAL');

    SELECT materia_id, periodo_id INTO v_materia, v_periodo FROM secciones WHERE id = p_id;
    IF v_materia IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La sección no existe';
    END IF;
    SELECT COUNT(*) INTO v_inscritos FROM inscripciones WHERE seccion_id = p_id AND estado = 'INSCRITA';
    IF v_inscritos > 0 AND (v_materia <> p_materia_id OR v_periodo <> p_periodo_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'No se puede cambiar la materia o el período de una sección con inscritos';
    END IF;
    IF p_cupo < v_inscritos THEN
        SET v_msg = CONCAT('El cupo no puede ser menor que los estudiantes inscritos (', v_inscritos, ')');
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
    END IF;
    CALL sp_seccion_validar(p_id, p_materia_id, p_periodo_id, p_docente_id, v_modalidad, p_aula_id, p_dias,
                            p_hora_inicio, p_hora_fin, p_cupo);
    IF EXISTS (SELECT 1 FROM secciones WHERE materia_id = p_materia_id AND periodo_id = p_periodo_id
               AND numero = p_numero AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe una sección con ese número para la materia en el período';
    END IF;
    UPDATE secciones
    SET materia_id = p_materia_id, periodo_id = p_periodo_id, docente_id = p_docente_id,
        numero = IFNULL(NULLIF(TRIM(p_numero), ''), numero), modalidad = v_modalidad,
        recinto_id = p_recinto_id, recinto_nombre = p_recinto_nombre,
        aula_id = IF(v_modalidad = 'VIRTUAL', NULL, p_aula_id), aula_nombre = IF(v_modalidad = 'VIRTUAL', NULL, p_aula_nombre),
        dias = p_dias, hora_inicio = p_hora_inicio, hora_fin = p_hora_fin, cupo = p_cupo,
        estado = IFNULL(p_estado, estado)
    WHERE id = p_id;
    CALL sp_seccion_obtener(p_id);
END $$

DROP PROCEDURE IF EXISTS sp_seccion_eliminar $$
CREATE PROCEDURE sp_seccion_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM secciones WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La sección no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM inscripciones WHERE seccion_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La sección tiene estudiantes: cámbiala a Cancelada en lugar de eliminarla';
    END IF;
    DELETE FROM secciones WHERE id = p_id;
END $$

-- =====================================================================
-- INSCRIPCIONES
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_inscripcion_obtener $$
CREATE PROCEDURE sp_inscripcion_obtener(IN p_id BIGINT)
BEGIN
    SELECT i.id, i.estudiante_id AS estudianteId, i.seccion_id AS seccionId, i.estado,
           i.fecha_inscripcion AS fechaInscripcion, i.fecha_retiro AS fechaRetiro,
           vs.materiaCodigo, vs.materiaNombre, vs.creditos, vs.numero, vs.periodoCodigo,
           vs.dias, vs.horaInicio, vs.horaFin, vs.aulaNombre, vs.recintoNombre, vs.docenteNombre
    FROM inscripciones i
    JOIN v_secciones vs ON vs.id = i.seccion_id
    WHERE i.id = p_id;
END $$

-- Inscribe al estudiante validando todas las reglas académicas.
-- p_por_admin = 1 permite inscripciones tardías (período en curso).
DROP PROCEDURE IF EXISTS sp_inscripcion_crear $$
CREATE PROCEDURE sp_inscripcion_crear(IN p_estudiante_id BIGINT, IN p_seccion_id BIGINT, IN p_por_admin TINYINT)
BEGIN
    DECLARE v_estado_est VARCHAR(20);
    DECLARE v_carrera BIGINT;
    DECLARE v_materia BIGINT;
    DECLARE v_periodo BIGINT;
    DECLARE v_estado_sec VARCHAR(12);
    DECLARE v_cupo INT;
    DECLARE v_creditos INT;
    DECLARE v_estado_per VARCHAR(20);
    DECLARE v_max INT;
    DECLARE v_inscritos INT;
    DECLARE v_creditos_periodo INT;
    DECLARE v_pendientes VARCHAR(255);
    DECLARE v_choque VARCHAR(60);
    DECLARE v_msg VARCHAR(128);
    DECLARE v_id BIGINT;

    SELECT estado, carrera_id INTO v_estado_est, v_carrera FROM estudiantes WHERE id = p_estudiante_id;
    IF v_estado_est IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El estudiante no existe';
    END IF;
    IF v_estado_est <> 'ACTIVO' THEN
        SET v_msg = CONCAT('El estudiante está en estado ', v_estado_est, ' y no puede inscribir materias');
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
    END IF;

    SELECT s.materia_id, s.periodo_id, s.estado, s.cupo, m.creditos, p.estado, p.max_creditos
    INTO v_materia, v_periodo, v_estado_sec, v_cupo, v_creditos, v_estado_per, v_max
    FROM secciones s
    JOIN materias m ON m.id = s.materia_id
    JOIN periodos p ON p.id = s.periodo_id
    WHERE s.id = p_seccion_id;
    IF v_materia IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La sección no existe';
    END IF;
    IF NOT (v_estado_per = 'INSCRIPCION' OR (IFNULL(p_por_admin, 0) = 1 AND v_estado_per = 'EN_CURSO')) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El período de esta sección no está abierto a inscripción';
    END IF;
    IF v_estado_sec <> 'ABIERTA' THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La sección está cerrada o cancelada';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pensum WHERE carrera_id = v_carrera AND materia_id = v_materia) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La materia no pertenece al pensum de la carrera del estudiante';
    END IF;
    IF EXISTS (SELECT 1 FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
               WHERE i.estudiante_id = p_estudiante_id AND i.estado = 'INSCRITA'
                 AND s.periodo_id = v_periodo AND s.materia_id = v_materia) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya está inscrito en esta materia en el período';
    END IF;
    IF fn_materia_aprobada(p_estudiante_id, v_materia) = 1 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La materia ya está aprobada';
    END IF;
    IF fn_materia_en_curso(p_estudiante_id, v_materia, v_periodo) = 1 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La materia se está cursando en otro período';
    END IF;

    SELECT GROUP_CONCAT(m.codigo ORDER BY m.codigo SEPARATOR ', ') INTO v_pendientes
    FROM prerrequisitos pr JOIN materias m ON m.id = pr.prerrequisito_id
    WHERE pr.materia_id = v_materia AND fn_materia_aprobada(p_estudiante_id, pr.prerrequisito_id) = 0;
    IF v_pendientes IS NOT NULL THEN
        SET v_msg = LEFT(CONCAT('Prerrequisitos sin aprobar: ', v_pendientes), 128);
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
    END IF;

    SELECT COUNT(*) INTO v_inscritos FROM inscripciones WHERE seccion_id = p_seccion_id AND estado = 'INSCRITA';
    IF v_inscritos >= v_cupo THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La sección no tiene cupo disponible';
    END IF;

    SELECT CONCAT(m.codigo, '-', s2.numero) INTO v_choque
    FROM inscripciones i
    JOIN secciones s2 ON s2.id = i.seccion_id
    JOIN materias m ON m.id = s2.materia_id
    JOIN secciones s ON s.id = p_seccion_id
    WHERE i.estudiante_id = p_estudiante_id AND i.estado = 'INSCRITA' AND s2.periodo_id = v_periodo
      AND ((s.dias + 0) & (s2.dias + 0)) <> 0
      AND s.hora_inicio < s2.hora_fin AND s2.hora_inicio < s.hora_fin
    LIMIT 1;
    IF v_choque IS NOT NULL THEN
        SET v_msg = CONCAT('Choque de horario con ', v_choque);
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
    END IF;

    SELECT IFNULL(SUM(m.creditos), 0) INTO v_creditos_periodo
    FROM inscripciones i
    JOIN secciones s ON s.id = i.seccion_id
    JOIN materias m ON m.id = s.materia_id
    WHERE i.estudiante_id = p_estudiante_id AND i.estado = 'INSCRITA' AND s.periodo_id = v_periodo;
    IF v_creditos_periodo + v_creditos > v_max THEN
        SET v_msg = CONCAT('Supera el máximo de ', v_max, ' créditos por período (lleva ', v_creditos_periodo, ')');
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
    END IF;

    -- Si se había retirado de esta misma sección, se reactiva la inscripción
    SELECT id INTO v_id FROM inscripciones WHERE estudiante_id = p_estudiante_id AND seccion_id = p_seccion_id;
    IF v_id IS NOT NULL THEN
        UPDATE inscripciones SET estado = 'INSCRITA', fecha_inscripcion = NOW(), fecha_retiro = NULL WHERE id = v_id;
    ELSE
        INSERT INTO inscripciones (estudiante_id, seccion_id) VALUES (p_estudiante_id, p_seccion_id);
        SET v_id = LAST_INSERT_ID();
    END IF;
    CALL sp_inscripcion_obtener(v_id);
END $$

-- Retiro: durante la inscripción se elimina; con el período en curso queda como RETIRADA (R en el récord)
DROP PROCEDURE IF EXISTS sp_inscripcion_retirar $$
CREATE PROCEDURE sp_inscripcion_retirar(IN p_id BIGINT, IN p_estudiante_id BIGINT, IN p_por_admin TINYINT)
BEGIN
    DECLARE v_estado VARCHAR(12);
    DECLARE v_estudiante BIGINT;
    DECLARE v_estado_per VARCHAR(20);
    DECLARE v_limite DATE;
    DECLARE v_msg VARCHAR(128);

    SELECT i.estado, i.estudiante_id, p.estado, p.fecha_limite_retiro
    INTO v_estado, v_estudiante, v_estado_per, v_limite
    FROM inscripciones i
    JOIN secciones s ON s.id = i.seccion_id
    JOIN periodos p ON p.id = s.periodo_id
    WHERE i.id = p_id;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La inscripción no existe';
    END IF;
    IF p_estudiante_id IS NOT NULL AND v_estudiante <> p_estudiante_id THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5403, MESSAGE_TEXT = 'Esa inscripción no te pertenece';
    END IF;
    IF v_estado = 'RETIRADA' THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'La materia ya estaba retirada';
    END IF;
    IF EXISTS (SELECT 1 FROM calificaciones WHERE inscripcion_id = p_id AND nota_final IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'No se puede retirar una materia que ya tiene calificación final';
    END IF;
    IF v_estado_per IN ('CERRADO', 'PLANIFICADO') THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El período no admite retiros';
    END IF;
    IF v_estado_per = 'EN_CURSO' AND IFNULL(p_por_admin, 0) = 0 AND v_limite IS NOT NULL AND CURDATE() > v_limite THEN
        SET v_msg = CONCAT('La fecha límite de retiro fue el ', DATE_FORMAT(v_limite, '%d/%m/%Y'));
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = v_msg;
    END IF;

    IF v_estado_per = 'INSCRIPCION' THEN
        DELETE FROM calificaciones WHERE inscripcion_id = p_id;
        DELETE FROM inscripciones WHERE id = p_id;
        SELECT p_id AS id, 'ELIMINADA' AS resultado;
    ELSE
        UPDATE inscripciones SET estado = 'RETIRADA', fecha_retiro = NOW() WHERE id = p_id;
        SELECT p_id AS id, 'RETIRADA' AS resultado;
    END IF;
END $$

-- Horario / materias del estudiante en un período (por defecto el actual)
DROP PROCEDURE IF EXISTS sp_inscripcion_listar_estudiante $$
CREATE PROCEDURE sp_inscripcion_listar_estudiante(IN p_estudiante_id BIGINT, IN p_periodo_id BIGINT)
BEGIN
    DECLARE v_periodo BIGINT DEFAULT p_periodo_id;
    IF v_periodo IS NULL THEN
        SELECT id INTO v_periodo FROM periodos WHERE actual = 1 LIMIT 1;
    END IF;
    SELECT i.id, i.seccion_id AS seccionId, i.estado, i.fecha_inscripcion AS fechaInscripcion,
           vs.materiaId, vs.materiaCodigo, vs.materiaNombre, vs.creditos, vs.numero, vs.modalidad,
           vs.periodoId, vs.periodoCodigo, vs.periodoEstado,
           vs.dias, vs.horaInicio, vs.horaFin, vs.aulaId, vs.aulaNombre, vs.recintoId, vs.recintoNombre, vs.docenteNombre,
           IF(c.publicada = 1, c.nota_final, NULL) AS notaFinal,
           IF(c.publicada = 1, c.literal, NULL) AS literal
    FROM inscripciones i
    JOIN v_secciones vs ON vs.id = i.seccion_id
    LEFT JOIN calificaciones c ON c.inscripcion_id = i.id
    WHERE i.estudiante_id = p_estudiante_id AND vs.periodoId = v_periodo
    ORDER BY i.estado, vs.horaInicio, vs.materiaCodigo;
END $$

-- Lista de clase con calificaciones (vista del docente)
DROP PROCEDURE IF EXISTS sp_inscripcion_listar_seccion $$
CREATE PROCEDURE sp_inscripcion_listar_seccion(IN p_seccion_id BIGINT)
BEGIN
    SELECT i.id AS inscripcionId, e.id AS estudianteId, e.matricula,
           CONCAT(e.apellidos, ', ', e.nombres) AS estudiante, e.email,
           i.estado, i.fecha_inscripcion AS fechaInscripcion,
           c.primer_parcial AS primerParcial, c.segundo_parcial AS segundoParcial,
           c.practicas, c.examen_final AS examenFinal, c.nota_final AS notaFinal, c.literal,
           IFNULL(c.publicada, 0) AS publicada
    FROM inscripciones i
    JOIN estudiantes e ON e.id = i.estudiante_id
    LEFT JOIN calificaciones c ON c.inscripcion_id = i.id
    WHERE i.seccion_id = p_seccion_id
    ORDER BY i.estado, e.apellidos, e.nombres;
END $$

-- Secciones disponibles para el estudiante en un período: solo materias de su pensum aún no aprobadas
DROP PROCEDURE IF EXISTS sp_oferta_estudiante $$
CREATE PROCEDURE sp_oferta_estudiante(IN p_estudiante_id BIGINT, IN p_periodo_id BIGINT)
BEGIN
    SELECT vs.id AS seccionId, vs.materiaId, vs.materiaCodigo, vs.materiaNombre, vs.creditos,
           pe.periodo_sugerido AS periodoSugerido, vs.numero, vs.modalidad,
           vs.dias, vs.horaInicio, vs.horaFin, vs.recintoId, vs.recintoNombre, vs.aulaNombre, vs.docenteNombre,
           vs.cupo, vs.inscritos, vs.cupo - vs.inscritos AS disponibles,
           EXISTS (SELECT 1 FROM inscripciones i WHERE i.seccion_id = vs.id AND i.estudiante_id = p_estudiante_id
                   AND i.estado = 'INSCRITA') AS inscrito,
           (SELECT i.id FROM inscripciones i WHERE i.seccion_id = vs.id AND i.estudiante_id = p_estudiante_id
             AND i.estado = 'INSCRITA') AS inscripcionId,
           (SELECT GROUP_CONCAT(m.codigo ORDER BY m.codigo SEPARATOR ', ')
              FROM prerrequisitos pr JOIN materias m ON m.id = pr.prerrequisito_id
             WHERE pr.materia_id = vs.materiaId AND fn_materia_aprobada(p_estudiante_id, pr.prerrequisito_id) = 0)
             AS prerrequisitosPendientes
    FROM v_secciones vs
    JOIN estudiantes e ON e.id = p_estudiante_id
    JOIN pensum pe ON pe.carrera_id = e.carrera_id AND pe.materia_id = vs.materiaId
    WHERE vs.periodoId = p_periodo_id AND vs.estado = 'ABIERTA'
      AND fn_materia_aprobada(p_estudiante_id, vs.materiaId) = 0
      AND fn_materia_en_curso(p_estudiante_id, vs.materiaId, p_periodo_id) = 0
    ORDER BY pe.periodo_sugerido, vs.materiaCodigo, vs.numero;
END $$

-- =====================================================================
-- CALIFICACIONES, RÉCORD E ÍNDICE
-- =====================================================================
-- p_docente_id = NULL cuando registra un administrador
DROP PROCEDURE IF EXISTS sp_calificacion_registrar $$
CREATE PROCEDURE sp_calificacion_registrar(
    IN p_inscripcion_id BIGINT, IN p_primer_parcial DECIMAL(5,2), IN p_segundo_parcial DECIMAL(5,2),
    IN p_practicas DECIMAL(5,2), IN p_examen_final DECIMAL(5,2), IN p_docente_id BIGINT)
BEGIN
    DECLARE v_estado VARCHAR(12);
    DECLARE v_docente BIGINT;
    DECLARE v_estado_per VARCHAR(20);
    DECLARE v_total DECIMAL(5,2);

    SELECT i.estado, s.docente_id, p.estado INTO v_estado, v_docente, v_estado_per
    FROM inscripciones i
    JOIN secciones s ON s.id = i.seccion_id
    JOIN periodos p ON p.id = s.periodo_id
    WHERE i.id = p_inscripcion_id;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La inscripción no existe';
    END IF;
    IF p_docente_id IS NOT NULL AND (v_docente IS NULL OR v_docente <> p_docente_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5403, MESSAGE_TEXT = 'Solo el docente de la sección puede registrar sus calificaciones';
    END IF;
    IF v_estado = 'RETIRADA' THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El estudiante retiró la materia';
    END IF;
    IF v_estado_per = 'CERRADO' THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El período está cerrado: las calificaciones ya no se pueden modificar';
    END IF;
    IF p_primer_parcial NOT BETWEEN 0 AND 25 OR p_segundo_parcial NOT BETWEEN 0 AND 25 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Los parciales se califican de 0 a 25 puntos';
    END IF;
    IF p_practicas NOT BETWEEN 0 AND 20 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Las prácticas se califican de 0 a 20 puntos';
    END IF;
    IF p_examen_final NOT BETWEEN 0 AND 30 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El examen final se califica de 0 a 30 puntos';
    END IF;

    -- La nota final solo existe cuando están los cuatro componentes
    IF p_primer_parcial IS NOT NULL AND p_segundo_parcial IS NOT NULL AND p_practicas IS NOT NULL AND p_examen_final IS NOT NULL THEN
        SET v_total = p_primer_parcial + p_segundo_parcial + p_practicas + p_examen_final;
    END IF;

    INSERT INTO calificaciones (inscripcion_id, primer_parcial, segundo_parcial, practicas, examen_final, nota_final, literal)
    VALUES (p_inscripcion_id, p_primer_parcial, p_segundo_parcial, p_practicas, p_examen_final, v_total, fn_literal(v_total))
    ON DUPLICATE KEY UPDATE
        primer_parcial = p_primer_parcial, segundo_parcial = p_segundo_parcial, practicas = p_practicas,
        examen_final = p_examen_final, nota_final = v_total, literal = fn_literal(v_total);

    SELECT i.id AS inscripcionId, c.primer_parcial AS primerParcial, c.segundo_parcial AS segundoParcial,
           c.practicas, c.examen_final AS examenFinal, c.nota_final AS notaFinal, c.literal, c.publicada
    FROM inscripciones i JOIN calificaciones c ON c.inscripcion_id = i.id
    WHERE i.id = p_inscripcion_id;
END $$

-- Hace visibles para los estudiantes las calificaciones registradas de la sección
DROP PROCEDURE IF EXISTS sp_calificacion_publicar $$
CREATE PROCEDURE sp_calificacion_publicar(IN p_seccion_id BIGINT, IN p_docente_id BIGINT)
BEGIN
    DECLARE v_docente BIGINT;
    DECLARE v_existe INT DEFAULT 0;
    SELECT COUNT(*), MAX(docente_id) INTO v_existe, v_docente FROM secciones WHERE id = p_seccion_id;
    IF v_existe = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La sección no existe';
    END IF;
    IF p_docente_id IS NOT NULL AND (v_docente IS NULL OR v_docente <> p_docente_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5403, MESSAGE_TEXT = 'Solo el docente de la sección puede publicar sus calificaciones';
    END IF;
    UPDATE calificaciones c
    JOIN inscripciones i ON i.id = c.inscripcion_id
    SET c.publicada = 1
    WHERE i.seccion_id = p_seccion_id AND i.estado = 'INSCRITA'
      AND (c.primer_parcial IS NOT NULL OR c.segundo_parcial IS NOT NULL OR c.practicas IS NOT NULL OR c.examen_final IS NOT NULL);
    SELECT ROW_COUNT() AS publicadas;
END $$

-- Récord de notas completo (p_solo_publicadas = 1 para la vista del estudiante)
DROP PROCEDURE IF EXISTS sp_record_estudiante $$
CREATE PROCEDURE sp_record_estudiante(IN p_estudiante_id BIGINT, IN p_solo_publicadas TINYINT)
BEGIN
    SELECT p.id AS periodoId, p.codigo AS periodoCodigo, p.nombre AS periodoNombre, p.estado AS periodoEstado,
           i.id AS inscripcionId, m.codigo AS materiaCodigo, m.nombre AS materiaNombre, m.creditos,
           s.numero AS seccion, CONCAT(d.nombres, ' ', d.apellidos) AS docente,
           i.estado AS estadoInscripcion,
           IF(p_solo_publicadas = 0 OR c.publicada = 1, c.primer_parcial, NULL)  AS primerParcial,
           IF(p_solo_publicadas = 0 OR c.publicada = 1, c.segundo_parcial, NULL) AS segundoParcial,
           IF(p_solo_publicadas = 0 OR c.publicada = 1, c.practicas, NULL)       AS practicas,
           IF(p_solo_publicadas = 0 OR c.publicada = 1, c.examen_final, NULL)    AS examenFinal,
           IF(p_solo_publicadas = 0 OR c.publicada = 1, c.nota_final, NULL)      AS notaFinal,
           CASE WHEN i.estado = 'RETIRADA' THEN 'R'
                WHEN p_solo_publicadas = 0 OR c.publicada = 1 THEN c.literal END  AS literal,
           CASE WHEN i.estado = 'RETIRADA' THEN 'RETIRADA'
                WHEN c.nota_final IS NULL OR (p_solo_publicadas = 1 AND c.publicada = 0) THEN 'EN_CURSO'
                WHEN c.nota_final >= 70 THEN 'APROBADA'
                ELSE 'REPROBADA' END AS situacion
    FROM inscripciones i
    JOIN secciones s ON s.id = i.seccion_id
    JOIN materias m ON m.id = s.materia_id
    JOIN periodos p ON p.id = s.periodo_id
    LEFT JOIN docentes d ON d.id = s.docente_id
    LEFT JOIN calificaciones c ON c.inscripcion_id = i.id
    WHERE i.estudiante_id = p_estudiante_id
    ORDER BY p.fecha_inicio, m.codigo;
END $$

-- Índice acumulado, créditos y avance en la carrera (solo calificaciones finales publicadas)
DROP PROCEDURE IF EXISTS sp_indice_estudiante $$
CREATE PROCEDURE sp_indice_estudiante(IN p_estudiante_id BIGINT)
BEGIN
    SELECT ve.id AS estudianteId, ve.matricula, ve.nombreCompleto, ve.carreraCodigo, ve.carreraNombre,
           ve.estado, ve.recintoNombre, ve.periodoIngreso,
           c.creditos_totales AS creditosCarrera,
           IFNULL(ROUND(SUM(fn_puntos(n.literal) * n.creditos) / NULLIF(SUM(n.creditos), 0), 2), 0) AS indice,
           IFNULL(SUM(IF(n.nota_final >= 70, n.creditos, 0)), 0) AS creditosAprobados,
           IFNULL(SUM(n.nota_final >= 70), 0) AS materiasAprobadas,
           IFNULL(SUM(n.nota_final < 70), 0) AS materiasReprobadas,
           (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
              JOIN periodos p ON p.id = s.periodo_id LEFT JOIN calificaciones c2 ON c2.inscripcion_id = i.id
             WHERE i.estudiante_id = ve.id AND i.estado = 'INSCRITA' AND p.estado <> 'CERRADO'
               AND (c2.nota_final IS NULL OR c2.publicada = 0)) AS materiasEnCurso,
           IFNULL(ROUND(SUM(IF(n.nota_final >= 70, n.creditos, 0)) * 100 / NULLIF(c.creditos_totales, 0), 1), 0) AS avance
    FROM v_estudiantes ve
    JOIN carreras c ON c.id = ve.carreraId
    LEFT JOIN (
        SELECT i.estudiante_id, m.creditos, ca.nota_final, ca.literal
        FROM inscripciones i
        JOIN secciones s ON s.id = i.seccion_id
        JOIN materias m ON m.id = s.materia_id
        JOIN calificaciones ca ON ca.inscripcion_id = i.id
        WHERE i.estado = 'INSCRITA' AND ca.publicada = 1 AND ca.nota_final IS NOT NULL
    ) n ON n.estudiante_id = ve.id
    WHERE ve.id = p_estudiante_id
    GROUP BY ve.id, ve.matricula, ve.nombreCompleto, ve.carreraCodigo, ve.carreraNombre, ve.estado,
             ve.recintoNombre, ve.periodoIngreso, c.creditos_totales;
END $$

-- Índice de cada período cursado (para la gráfica de evolución)
DROP PROCEDURE IF EXISTS sp_indice_por_periodo $$
CREATE PROCEDURE sp_indice_por_periodo(IN p_estudiante_id BIGINT)
BEGIN
    SELECT p.codigo AS periodoCodigo, p.nombre AS periodoNombre,
           ROUND(SUM(fn_puntos(c.literal) * m.creditos) / NULLIF(SUM(m.creditos), 0), 2) AS indice,
           SUM(m.creditos) AS creditos
    FROM inscripciones i
    JOIN secciones s ON s.id = i.seccion_id
    JOIN materias m ON m.id = s.materia_id
    JOIN periodos p ON p.id = s.periodo_id
    JOIN calificaciones c ON c.inscripcion_id = i.id
    WHERE i.estudiante_id = p_estudiante_id AND i.estado = 'INSCRITA' AND c.publicada = 1 AND c.nota_final IS NOT NULL
    GROUP BY p.id, p.codigo, p.nombre, p.fecha_inicio
    ORDER BY p.fecha_inicio;
END $$

-- =====================================================================
-- RESÚMENES PARA LOS PANELES
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_resumen_admin $$
CREATE PROCEDURE sp_resumen_admin()
BEGIN
    SELECT (SELECT COUNT(*) FROM estudiantes WHERE estado = 'ACTIVO') AS estudiantesActivos,
           (SELECT COUNT(*) FROM estudiantes) AS estudiantesTotal,
           (SELECT COUNT(*) FROM docentes WHERE activo = 1) AS docentesActivos,
           (SELECT COUNT(*) FROM carreras WHERE activa = 1) AS carreras,
           (SELECT COUNT(*) FROM materias WHERE activa = 1) AS materias,
           pa.id AS periodoActualId, pa.codigo AS periodoActual, pa.nombre AS periodoActualNombre,
           (SELECT COUNT(*) FROM secciones WHERE periodo_id = pa.id) AS seccionesActuales,
           (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
             WHERE s.periodo_id = pa.id AND i.estado = 'INSCRITA') AS inscripcionesActuales,
           pi.id AS periodoInscripcionId, pi.codigo AS periodoInscripcion, pi.nombre AS periodoInscripcionNombre,
           pi.fin_inscripcion AS finInscripcion,
           (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
             WHERE s.periodo_id = pi.id AND i.estado = 'INSCRITA') AS inscripcionesAbiertas,
           (SELECT COUNT(DISTINCT i.estudiante_id) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
             WHERE s.periodo_id = pi.id AND i.estado = 'INSCRITA') AS estudiantesInscritosAbiertas
    FROM (SELECT 1 AS uno) x
    LEFT JOIN periodos pa ON pa.actual = 1
    LEFT JOIN periodos pi ON pi.id = (SELECT id FROM periodos WHERE estado = 'INSCRIPCION' ORDER BY fecha_inicio LIMIT 1)
    LIMIT 1;
END $$

DROP PROCEDURE IF EXISTS sp_resumen_por_carrera $$
CREATE PROCEDURE sp_resumen_por_carrera()
BEGIN
    SELECT c.id, c.codigo, c.nombre,
           COUNT(DISTINCT e.id) AS estudiantes,
           ROUND(AVG(ind.indice), 2) AS indicePromedio
    FROM carreras c
    LEFT JOIN estudiantes e ON e.carrera_id = c.id AND e.estado = 'ACTIVO'
    LEFT JOIN (
        SELECT i.estudiante_id,
               SUM(fn_puntos(ca.literal) * m.creditos) / NULLIF(SUM(m.creditos), 0) AS indice
        FROM inscripciones i
        JOIN secciones s ON s.id = i.seccion_id
        JOIN materias m ON m.id = s.materia_id
        JOIN calificaciones ca ON ca.inscripcion_id = i.id
        WHERE i.estado = 'INSCRITA' AND ca.publicada = 1 AND ca.nota_final IS NOT NULL
        GROUP BY i.estudiante_id
    ) ind ON ind.estudiante_id = e.id
    WHERE c.activa = 1
    GROUP BY c.id, c.codigo, c.nombre
    ORDER BY estudiantes DESC, c.nombre;
END $$

-- Distribución de literales (A-F) en un período, para la gráfica de rendimiento
DROP PROCEDURE IF EXISTS sp_resumen_literales $$
CREATE PROCEDURE sp_resumen_literales(IN p_periodo_id BIGINT)
BEGIN
    SELECT l.literal, COUNT(c.inscripcion_id) AS total
    FROM (SELECT 'A' AS literal UNION ALL SELECT 'B' UNION ALL SELECT 'C' UNION ALL SELECT 'D' UNION ALL SELECT 'F') l
    LEFT JOIN calificaciones c ON c.literal = l.literal
        AND c.inscripcion_id IN (SELECT i.id FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
                                  WHERE (p_periodo_id IS NULL OR s.periodo_id = p_periodo_id) AND i.estado = 'INSCRITA')
    GROUP BY l.literal
    ORDER BY l.literal;
END $$

DROP PROCEDURE IF EXISTS sp_resumen_inscripciones_periodos $$
CREATE PROCEDURE sp_resumen_inscripciones_periodos()
BEGIN
    SELECT p.codigo AS periodo, p.nombre, p.estado,
           COUNT(i.id) AS inscripciones,
           COUNT(DISTINCT i.estudiante_id) AS estudiantes
    FROM periodos p
    LEFT JOIN secciones s ON s.periodo_id = p.id
    LEFT JOIN inscripciones i ON i.seccion_id = s.id AND i.estado = 'INSCRITA'
    GROUP BY p.id, p.codigo, p.nombre, p.estado, p.fecha_inicio
    ORDER BY p.fecha_inicio;
END $$

DROP PROCEDURE IF EXISTS sp_resumen_docente $$
CREATE PROCEDURE sp_resumen_docente(IN p_docente_id BIGINT)
BEGIN
    SELECT vd.id AS docenteId, vd.nombreCompleto, vd.especialidad,
           pa.codigo AS periodoActual, pa.nombre AS periodoActualNombre,
           (SELECT COUNT(*) FROM secciones s WHERE s.docente_id = vd.id AND s.periodo_id = pa.id) AS secciones,
           (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
             WHERE s.docente_id = vd.id AND s.periodo_id = pa.id AND i.estado = 'INSCRITA') AS estudiantes,
           (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
              LEFT JOIN calificaciones c ON c.inscripcion_id = i.id
             WHERE s.docente_id = vd.id AND s.periodo_id = pa.id AND i.estado = 'INSCRITA'
               AND c.nota_final IS NULL) AS calificacionesPendientes,
           (SELECT COUNT(*) FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
              JOIN calificaciones c ON c.inscripcion_id = i.id
             WHERE s.docente_id = vd.id AND s.periodo_id = pa.id AND i.estado = 'INSCRITA'
               AND c.publicada = 0) AS sinPublicar
    FROM v_docentes vd
    LEFT JOIN periodos pa ON pa.actual = 1
    WHERE vd.id = p_docente_id;
END $$

DELIMITER ;
