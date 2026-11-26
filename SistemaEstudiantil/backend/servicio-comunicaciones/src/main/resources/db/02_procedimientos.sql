-- =====================================================================
-- servicio-comunicaciones · base sige_comunicaciones · VISTAS Y PROCEDIMIENTOS
-- =====================================================================

DELIMITER $$

CREATE OR REPLACE VIEW v_anuncios AS
SELECT a.id, a.titulo, a.contenido, a.categoria, a.audiencia,
       a.recinto_id AS recintoId, a.recinto_nombre AS recintoNombre,
       a.fijado,
       a.publicado_desde AS publicadoDesde, a.publicado_hasta AS publicadoHasta,
       (a.publicado_desde <= CURDATE() AND (a.publicado_hasta IS NULL OR a.publicado_hasta >= CURDATE())) AS vigente,
       a.autor, a.creado_en AS creadoEn, a.actualizado_en AS actualizadoEn
FROM anuncios a $$

CREATE OR REPLACE VIEW v_eventos AS
SELECT e.id, e.titulo, e.descripcion, e.tipo,
       e.fecha_inicio AS fechaInicio, IFNULL(e.fecha_fin, e.fecha_inicio) AS fechaFin,
       e.periodo_codigo AS periodoCodigo, e.recinto_id AS recintoId, e.recinto_nombre AS recintoNombre
FROM eventos e $$

CREATE OR REPLACE VIEW v_tramites AS
SELECT t.id, t.codigo, t.nombre, t.categoria, t.descripcion, t.requisitos, t.pasos, t.costo, t.duracion,
       t.departamento, t.modalidad, t.activo
FROM tramites t $$

-- =====================================================================
-- ANUNCIOS
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_anuncio_listar $$
CREATE PROCEDURE sp_anuncio_listar(IN p_buscar VARCHAR(100), IN p_categoria VARCHAR(20))
BEGIN
    SELECT * FROM v_anuncios
    WHERE (p_categoria IS NULL OR p_categoria = '' OR categoria = p_categoria)
      AND (p_buscar IS NULL OR p_buscar = '' OR titulo LIKE CONCAT('%', p_buscar, '%')
           OR contenido LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY fijado DESC, publicadoDesde DESC, id DESC;
END $$

-- Anuncios publicados hoy para una audiencia ('ESTUDIANTES' o 'DOCENTES'; NULL = todos)
DROP PROCEDURE IF EXISTS sp_anuncio_vigentes $$
CREATE PROCEDURE sp_anuncio_vigentes(IN p_audiencia VARCHAR(20), IN p_recinto_id BIGINT, IN p_limite INT)
BEGIN
    SELECT * FROM v_anuncios
    WHERE vigente = 1
      AND (p_audiencia IS NULL OR audiencia = 'TODOS' OR audiencia = p_audiencia)
      AND (p_recinto_id IS NULL OR recintoId IS NULL OR recintoId = p_recinto_id)
    ORDER BY fijado DESC, categoria = 'URGENTE' DESC, publicadoDesde DESC, id DESC
    LIMIT p_limite;
END $$

DROP PROCEDURE IF EXISTS sp_anuncio_obtener $$
CREATE PROCEDURE sp_anuncio_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_anuncios WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_anuncio_crear $$
CREATE PROCEDURE sp_anuncio_crear(
    IN p_titulo VARCHAR(160), IN p_contenido TEXT, IN p_categoria VARCHAR(20), IN p_audiencia VARCHAR(20),
    IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120), IN p_fijado TINYINT, IN p_desde DATE, IN p_hasta DATE,
    IN p_autor VARCHAR(120))
BEGIN
    IF p_hasta IS NOT NULL AND p_hasta < IFNULL(p_desde, CURDATE()) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha final de publicación no puede ser anterior a la inicial';
    END IF;
    INSERT INTO anuncios (titulo, contenido, categoria, audiencia, recinto_id, recinto_nombre, fijado,
                          publicado_desde, publicado_hasta, autor)
    VALUES (p_titulo, p_contenido, IFNULL(p_categoria, 'GENERAL'), IFNULL(p_audiencia, 'TODOS'), p_recinto_id,
            p_recinto_nombre, IFNULL(p_fijado, 0), IFNULL(p_desde, CURDATE()), p_hasta, p_autor);
    SELECT * FROM v_anuncios WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_anuncio_actualizar $$
CREATE PROCEDURE sp_anuncio_actualizar(
    IN p_id BIGINT, IN p_titulo VARCHAR(160), IN p_contenido TEXT, IN p_categoria VARCHAR(20), IN p_audiencia VARCHAR(20),
    IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120), IN p_fijado TINYINT, IN p_desde DATE, IN p_hasta DATE)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM anuncios WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El anuncio no existe';
    END IF;
    IF p_hasta IS NOT NULL AND p_hasta < IFNULL(p_desde, CURDATE()) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha final de publicación no puede ser anterior a la inicial';
    END IF;
    UPDATE anuncios
    SET titulo = p_titulo, contenido = p_contenido, categoria = IFNULL(p_categoria, 'GENERAL'),
        audiencia = IFNULL(p_audiencia, 'TODOS'), recinto_id = p_recinto_id, recinto_nombre = p_recinto_nombre,
        fijado = IFNULL(p_fijado, 0), publicado_desde = IFNULL(p_desde, publicado_desde), publicado_hasta = p_hasta
    WHERE id = p_id;
    SELECT * FROM v_anuncios WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_anuncio_eliminar $$
CREATE PROCEDURE sp_anuncio_eliminar(IN p_id BIGINT)
BEGIN
    DELETE FROM anuncios WHERE id = p_id;
    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El anuncio no existe';
    END IF;
END $$

-- =====================================================================
-- CALENDARIO ACADÉMICO
-- =====================================================================
-- Eventos que se cruzan con el rango [p_desde, p_hasta]
DROP PROCEDURE IF EXISTS sp_evento_listar $$
CREATE PROCEDURE sp_evento_listar(IN p_desde DATE, IN p_hasta DATE, IN p_tipo VARCHAR(20))
BEGIN
    SELECT * FROM v_eventos
    WHERE (p_desde IS NULL OR fechaFin >= p_desde)
      AND (p_hasta IS NULL OR fechaInicio <= p_hasta)
      AND (p_tipo IS NULL OR p_tipo = '' OR tipo = p_tipo)
    ORDER BY fechaInicio, id;
END $$

DROP PROCEDURE IF EXISTS sp_evento_proximos $$
CREATE PROCEDURE sp_evento_proximos(IN p_dias INT, IN p_limite INT)
BEGIN
    SELECT *, DATEDIFF(fechaInicio, CURDATE()) AS diasFaltantes
    FROM v_eventos
    WHERE fechaFin >= CURDATE() AND fechaInicio <= DATE_ADD(CURDATE(), INTERVAL p_dias DAY)
    ORDER BY fechaInicio, id
    LIMIT p_limite;
END $$

DROP PROCEDURE IF EXISTS sp_evento_obtener $$
CREATE PROCEDURE sp_evento_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_eventos WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_evento_crear $$
CREATE PROCEDURE sp_evento_crear(
    IN p_titulo VARCHAR(160), IN p_descripcion TEXT, IN p_tipo VARCHAR(20), IN p_inicio DATE, IN p_fin DATE,
    IN p_periodo VARCHAR(10), IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120))
BEGIN
    IF p_fin IS NOT NULL AND p_fin < p_inicio THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha final no puede ser anterior a la inicial';
    END IF;
    INSERT INTO eventos (titulo, descripcion, tipo, fecha_inicio, fecha_fin, periodo_codigo, recinto_id, recinto_nombre)
    VALUES (p_titulo, NULLIF(p_descripcion, ''), p_tipo, p_inicio, p_fin, NULLIF(p_periodo, ''), p_recinto_id, p_recinto_nombre);
    SELECT * FROM v_eventos WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_evento_actualizar $$
CREATE PROCEDURE sp_evento_actualizar(
    IN p_id BIGINT, IN p_titulo VARCHAR(160), IN p_descripcion TEXT, IN p_tipo VARCHAR(20), IN p_inicio DATE, IN p_fin DATE,
    IN p_periodo VARCHAR(10), IN p_recinto_id BIGINT, IN p_recinto_nombre VARCHAR(120))
BEGIN
    IF NOT EXISTS (SELECT 1 FROM eventos WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El evento no existe';
    END IF;
    IF p_fin IS NOT NULL AND p_fin < p_inicio THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La fecha final no puede ser anterior a la inicial';
    END IF;
    UPDATE eventos
    SET titulo = p_titulo, descripcion = NULLIF(p_descripcion, ''), tipo = p_tipo, fecha_inicio = p_inicio,
        fecha_fin = p_fin, periodo_codigo = NULLIF(p_periodo, ''), recinto_id = p_recinto_id, recinto_nombre = p_recinto_nombre
    WHERE id = p_id;
    SELECT * FROM v_eventos WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_evento_eliminar $$
CREATE PROCEDURE sp_evento_eliminar(IN p_id BIGINT)
BEGIN
    DELETE FROM eventos WHERE id = p_id;
    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El evento no existe';
    END IF;
END $$

-- =====================================================================
-- TRÁMITES (procesos institucionales)
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_tramite_listar $$
CREATE PROCEDURE sp_tramite_listar(IN p_buscar VARCHAR(100), IN p_categoria VARCHAR(20), IN p_solo_activos TINYINT)
BEGIN
    SELECT * FROM v_tramites
    WHERE (p_solo_activos IS NULL OR p_solo_activos = 0 OR activo = 1)
      AND (p_categoria IS NULL OR p_categoria = '' OR categoria = p_categoria)
      AND (p_buscar IS NULL OR p_buscar = '' OR nombre LIKE CONCAT('%', p_buscar, '%')
           OR descripcion LIKE CONCAT('%', p_buscar, '%') OR codigo LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY categoria, nombre;
END $$

DROP PROCEDURE IF EXISTS sp_tramite_obtener $$
CREATE PROCEDURE sp_tramite_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_tramites WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_tramite_crear $$
CREATE PROCEDURE sp_tramite_crear(
    IN p_codigo VARCHAR(12), IN p_nombre VARCHAR(150), IN p_categoria VARCHAR(20), IN p_descripcion TEXT,
    IN p_requisitos TEXT, IN p_pasos TEXT, IN p_costo DECIMAL(10,2), IN p_duracion VARCHAR(80),
    IN p_departamento VARCHAR(120), IN p_modalidad VARCHAR(20), IN p_activo TINYINT)
BEGIN
    IF EXISTS (SELECT 1 FROM tramites WHERE codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un trámite con ese código';
    END IF;
    IF p_costo < 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El costo no puede ser negativo';
    END IF;
    INSERT INTO tramites (codigo, nombre, categoria, descripcion, requisitos, pasos, costo, duracion, departamento, modalidad, activo)
    VALUES (UPPER(p_codigo), p_nombre, p_categoria, p_descripcion, NULLIF(p_requisitos, ''), NULLIF(p_pasos, ''),
            IFNULL(p_costo, 0), NULLIF(p_duracion, ''), NULLIF(p_departamento, ''), IFNULL(p_modalidad, 'MIXTA'), IFNULL(p_activo, 1));
    SELECT * FROM v_tramites WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_tramite_actualizar $$
CREATE PROCEDURE sp_tramite_actualizar(
    IN p_id BIGINT, IN p_codigo VARCHAR(12), IN p_nombre VARCHAR(150), IN p_categoria VARCHAR(20), IN p_descripcion TEXT,
    IN p_requisitos TEXT, IN p_pasos TEXT, IN p_costo DECIMAL(10,2), IN p_duracion VARCHAR(80),
    IN p_departamento VARCHAR(120), IN p_modalidad VARCHAR(20), IN p_activo TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM tramites WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El trámite no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM tramites WHERE codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otro trámite con ese código';
    END IF;
    IF p_costo < 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El costo no puede ser negativo';
    END IF;
    UPDATE tramites
    SET codigo = UPPER(p_codigo), nombre = p_nombre, categoria = p_categoria, descripcion = p_descripcion,
        requisitos = NULLIF(p_requisitos, ''), pasos = NULLIF(p_pasos, ''), costo = IFNULL(p_costo, 0),
        duracion = NULLIF(p_duracion, ''), departamento = NULLIF(p_departamento, ''),
        modalidad = IFNULL(p_modalidad, 'MIXTA'), activo = IFNULL(p_activo, 1)
    WHERE id = p_id;
    SELECT * FROM v_tramites WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_tramite_eliminar $$
CREATE PROCEDURE sp_tramite_eliminar(IN p_id BIGINT)
BEGIN
    DELETE FROM tramites WHERE id = p_id;
    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El trámite no existe';
    END IF;
END $$

-- =====================================================================
-- PREGUNTAS FRECUENTES
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_faq_listar $$
CREATE PROCEDURE sp_faq_listar(IN p_buscar VARCHAR(100), IN p_categoria VARCHAR(60), IN p_solo_activas TINYINT)
BEGIN
    SELECT id, categoria, pregunta, respuesta, orden, activa
    FROM preguntas_frecuentes
    WHERE (p_solo_activas IS NULL OR p_solo_activas = 0 OR activa = 1)
      AND (p_categoria IS NULL OR p_categoria = '' OR categoria = p_categoria)
      AND (p_buscar IS NULL OR p_buscar = '' OR pregunta LIKE CONCAT('%', p_buscar, '%')
           OR respuesta LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY categoria, orden, id;
END $$

DROP PROCEDURE IF EXISTS sp_faq_crear $$
CREATE PROCEDURE sp_faq_crear(IN p_categoria VARCHAR(60), IN p_pregunta VARCHAR(300), IN p_respuesta TEXT, IN p_orden INT, IN p_activa TINYINT)
BEGIN
    INSERT INTO preguntas_frecuentes (categoria, pregunta, respuesta, orden, activa)
    VALUES (p_categoria, p_pregunta, p_respuesta, IFNULL(p_orden, 0), IFNULL(p_activa, 1));
    SELECT id, categoria, pregunta, respuesta, orden, activa FROM preguntas_frecuentes WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_faq_actualizar $$
CREATE PROCEDURE sp_faq_actualizar(IN p_id BIGINT, IN p_categoria VARCHAR(60), IN p_pregunta VARCHAR(300), IN p_respuesta TEXT, IN p_orden INT, IN p_activa TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM preguntas_frecuentes WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La pregunta no existe';
    END IF;
    UPDATE preguntas_frecuentes
    SET categoria = p_categoria, pregunta = p_pregunta, respuesta = p_respuesta, orden = IFNULL(p_orden, 0), activa = IFNULL(p_activa, 1)
    WHERE id = p_id;
    SELECT id, categoria, pregunta, respuesta, orden, activa FROM preguntas_frecuentes WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_faq_eliminar $$
CREATE PROCEDURE sp_faq_eliminar(IN p_id BIGINT)
BEGIN
    DELETE FROM preguntas_frecuentes WHERE id = p_id;
    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La pregunta no existe';
    END IF;
END $$

-- =====================================================================
-- BASE DE CONOCIMIENTO: búsqueda por relevancia (FULLTEXT) en preguntas frecuentes,
-- trámites, anuncios vigentes y calendario. La usa el asistente IA.
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_conocimiento_buscar $$
CREATE PROCEDURE sp_conocimiento_buscar(IN p_texto VARCHAR(300), IN p_audiencia VARCHAR(20), IN p_limite INT)
BEGIN
    SELECT * FROM (
        SELECT 'PREGUNTA_FRECUENTE' AS tipo, f.id, f.pregunta AS titulo, f.respuesta AS contenido, f.categoria,
               MATCH(f.pregunta, f.respuesta) AGAINST (p_texto IN NATURAL LANGUAGE MODE) * 1.2 AS relevancia
        FROM preguntas_frecuentes f
        WHERE f.activa = 1 AND MATCH(f.pregunta, f.respuesta) AGAINST (p_texto IN NATURAL LANGUAGE MODE)
        UNION ALL
        SELECT 'TRAMITE', t.id, t.nombre,
               CONCAT(t.descripcion,
                      '\nRequisitos:\n', IFNULL(t.requisitos, 'Ninguno'),
                      '\nPasos:\n', IFNULL(t.pasos, '-'),
                      '\nCosto: RD$ ', FORMAT(t.costo, 2), ' · Duración: ', IFNULL(t.duracion, 'variable'),
                      ' · Departamento: ', IFNULL(t.departamento, 'Registro'), ' · Modalidad: ', t.modalidad),
               t.categoria,
               MATCH(t.nombre, t.descripcion, t.requisitos, t.pasos) AGAINST (p_texto IN NATURAL LANGUAGE MODE)
        FROM tramites t
        WHERE t.activo = 1 AND MATCH(t.nombre, t.descripcion, t.requisitos, t.pasos) AGAINST (p_texto IN NATURAL LANGUAGE MODE)
        UNION ALL
        SELECT 'ANUNCIO', a.id, a.titulo, a.contenido, a.categoria,
               MATCH(a.titulo, a.contenido) AGAINST (p_texto IN NATURAL LANGUAGE MODE)
        FROM anuncios a
        WHERE a.publicado_desde <= CURDATE() AND (a.publicado_hasta IS NULL OR a.publicado_hasta >= CURDATE())
          AND (p_audiencia IS NULL OR a.audiencia = 'TODOS' OR a.audiencia = p_audiencia)
          AND MATCH(a.titulo, a.contenido) AGAINST (p_texto IN NATURAL LANGUAGE MODE)
        UNION ALL
        SELECT 'EVENTO', e.id, e.titulo,
               CONCAT(IFNULL(e.descripcion, ''), ' (', DATE_FORMAT(e.fecha_inicio, '%d/%m/%Y'),
                      IF(e.fecha_fin IS NOT NULL AND e.fecha_fin <> e.fecha_inicio, CONCAT(' al ', DATE_FORMAT(e.fecha_fin, '%d/%m/%Y')), ''), ')'),
               e.tipo,
               MATCH(e.titulo, e.descripcion) AGAINST (p_texto IN NATURAL LANGUAGE MODE) * 0.9
        FROM eventos e
        WHERE IFNULL(e.fecha_fin, e.fecha_inicio) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
          AND MATCH(e.titulo, e.descripcion) AGAINST (p_texto IN NATURAL LANGUAGE MODE)
    ) r
    ORDER BY relevancia DESC
    LIMIT p_limite;
END $$

DROP PROCEDURE IF EXISTS sp_comunicaciones_resumen $$
CREATE PROCEDURE sp_comunicaciones_resumen()
BEGIN
    SELECT (SELECT COUNT(*) FROM anuncios WHERE publicado_desde <= CURDATE()
              AND (publicado_hasta IS NULL OR publicado_hasta >= CURDATE())) AS anunciosVigentes,
           (SELECT COUNT(*) FROM eventos WHERE IFNULL(fecha_fin, fecha_inicio) >= CURDATE()) AS eventosProximos,
           (SELECT COUNT(*) FROM tramites WHERE activo = 1) AS tramites,
           (SELECT COUNT(*) FROM preguntas_frecuentes WHERE activa = 1) AS preguntas;
END $$

DELIMITER ;
