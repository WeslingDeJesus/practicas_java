-- =====================================================================
-- servicio-asistente · base sige_asistente · PROCEDIMIENTOS ALMACENADOS
-- =====================================================================

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_conversacion_crear $$
CREATE PROCEDURE sp_conversacion_crear(IN p_usuario_id BIGINT, IN p_usuario VARCHAR(40), IN p_rol VARCHAR(20), IN p_titulo VARCHAR(120))
BEGIN
    INSERT INTO conversaciones (usuario_id, usuario, rol, titulo) VALUES (p_usuario_id, p_usuario, p_rol, LEFT(p_titulo, 120));
    SELECT id, titulo, creada_en AS creadaEn, actualizada_en AS actualizadaEn FROM conversaciones WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_conversacion_listar $$
CREATE PROCEDURE sp_conversacion_listar(IN p_usuario_id BIGINT)
BEGIN
    SELECT c.id, c.titulo, c.creada_en AS creadaEn, c.actualizada_en AS actualizadaEn,
           (SELECT COUNT(*) FROM mensajes m WHERE m.conversacion_id = c.id) AS mensajes
    FROM conversaciones c
    WHERE c.usuario_id = p_usuario_id
    ORDER BY c.actualizada_en DESC
    LIMIT 50;
END $$

-- Solo devuelve la conversación si pertenece al usuario
DROP PROCEDURE IF EXISTS sp_conversacion_obtener $$
CREATE PROCEDURE sp_conversacion_obtener(IN p_id BIGINT, IN p_usuario_id BIGINT)
BEGIN
    SELECT id, titulo, creada_en AS creadaEn, actualizada_en AS actualizadaEn
    FROM conversaciones WHERE id = p_id AND usuario_id = p_usuario_id;
END $$

DROP PROCEDURE IF EXISTS sp_conversacion_eliminar $$
CREATE PROCEDURE sp_conversacion_eliminar(IN p_id BIGINT, IN p_usuario_id BIGINT)
BEGIN
    DELETE FROM conversaciones WHERE id = p_id AND usuario_id = p_usuario_id;
    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'La conversación no existe';
    END IF;
END $$

DROP PROCEDURE IF EXISTS sp_mensaje_agregar $$
CREATE PROCEDURE sp_mensaje_agregar(
    IN p_conversacion_id BIGINT, IN p_rol VARCHAR(10), IN p_contenido MEDIUMTEXT, IN p_herramientas VARCHAR(500),
    IN p_modo VARCHAR(10), IN p_tokens_entrada INT, IN p_tokens_salida INT)
BEGIN
    INSERT INTO mensajes (conversacion_id, rol, contenido, herramientas, modo, tokens_entrada, tokens_salida)
    VALUES (p_conversacion_id, p_rol, p_contenido, NULLIF(LEFT(p_herramientas, 500), ''), p_modo, p_tokens_entrada, p_tokens_salida);
    UPDATE conversaciones SET actualizada_en = NOW() WHERE id = p_conversacion_id;
    SELECT id, rol, contenido, herramientas, modo, util, creado_en AS creadoEn FROM mensajes WHERE id = LAST_INSERT_ID();
END $$

-- Últimos p_limite mensajes en orden cronológico
DROP PROCEDURE IF EXISTS sp_mensaje_listar $$
CREATE PROCEDURE sp_mensaje_listar(IN p_conversacion_id BIGINT, IN p_limite INT)
BEGIN
    SELECT * FROM (
        SELECT id, rol, contenido, herramientas, modo, util, creado_en AS creadoEn
        FROM mensajes WHERE conversacion_id = p_conversacion_id
        ORDER BY id DESC LIMIT p_limite
    ) ultimos
    ORDER BY id;
END $$

DROP PROCEDURE IF EXISTS sp_mensaje_valorar $$
CREATE PROCEDURE sp_mensaje_valorar(IN p_mensaje_id BIGINT, IN p_usuario_id BIGINT, IN p_util TINYINT)
BEGIN
    UPDATE mensajes m JOIN conversaciones c ON c.id = m.conversacion_id
    SET m.util = p_util
    WHERE m.id = p_mensaje_id AND c.usuario_id = p_usuario_id AND m.rol = 'ASISTENTE';
    IF ROW_COUNT() = 0 AND NOT EXISTS (
        SELECT 1 FROM mensajes m JOIN conversaciones c ON c.id = m.conversacion_id
        WHERE m.id = p_mensaje_id AND c.usuario_id = p_usuario_id AND m.rol = 'ASISTENTE') THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El mensaje no existe';
    END IF;
END $$

-- Indicadores de uso para administración
DROP PROCEDURE IF EXISTS sp_asistente_estadisticas $$
CREATE PROCEDURE sp_asistente_estadisticas()
BEGIN
    SELECT (SELECT COUNT(*) FROM conversaciones) AS conversaciones,
           (SELECT COUNT(DISTINCT usuario_id) FROM conversaciones) AS usuarios,
           (SELECT COUNT(*) FROM mensajes WHERE rol = 'USUARIO') AS preguntas,
           (SELECT COUNT(*) FROM mensajes WHERE rol = 'USUARIO' AND creado_en >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS preguntasSemana,
           (SELECT COUNT(*) FROM mensajes WHERE modo = 'IA') AS respuestasIa,
           (SELECT COUNT(*) FROM mensajes WHERE modo = 'BASICO') AS respuestasBasicas,
           (SELECT COUNT(*) FROM mensajes WHERE util = 1) AS valoracionesUtiles,
           (SELECT COUNT(*) FROM mensajes WHERE util = 0) AS valoracionesNoUtiles,
           (SELECT IFNULL(SUM(tokens_entrada), 0) FROM mensajes) AS tokensEntrada,
           (SELECT IFNULL(SUM(tokens_salida), 0) FROM mensajes) AS tokensSalida;
END $$

DELIMITER ;
