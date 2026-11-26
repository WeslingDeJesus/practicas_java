-- =====================================================================
-- servicio-campus · base sige_campus · VISTAS Y PROCEDIMIENTOS ALMACENADOS
-- Distancias con la función espacial ST_Distance_Sphere de MySQL (metros sobre la esfera terrestre).
-- =====================================================================

DELIMITER $$

CREATE OR REPLACE VIEW v_recintos AS
SELECT r.id, r.codigo, r.nombre, r.direccion, r.ciudad, r.provincia, r.telefono, r.email, r.horario, r.descripcion,
       r.latitud, r.longitud,
       r.es_principal AS esPrincipal,
       r.activo,
       (SELECT COUNT(*) FROM edificios e WHERE e.recinto_id = r.id) AS edificios,
       (SELECT COUNT(*) FROM aulas a JOIN edificios e ON e.id = a.edificio_id WHERE e.recinto_id = r.id AND a.activa = 1) AS aulas,
       (SELECT IFNULL(SUM(a.capacidad), 0) FROM aulas a JOIN edificios e ON e.id = a.edificio_id
         WHERE e.recinto_id = r.id AND a.activa = 1) AS capacidadTotal
FROM recintos r $$

CREATE OR REPLACE VIEW v_edificios AS
SELECT e.id, e.recinto_id AS recintoId, r.nombre AS recintoNombre, e.codigo, e.nombre, e.descripcion, e.pisos,
       IFNULL(e.latitud, r.latitud) AS latitud,
       IFNULL(e.longitud, r.longitud) AS longitud,
       e.activo,
       (SELECT COUNT(*) FROM aulas a WHERE a.edificio_id = e.id) AS aulas
FROM edificios e
JOIN recintos r ON r.id = e.recinto_id $$

-- Las aulas usan las coordenadas de su edificio (o del recinto si el edificio no tiene)
CREATE OR REPLACE VIEW v_aulas AS
SELECT a.id, a.codigo, a.nombre, a.tipo, a.capacidad, a.piso, a.recursos, a.accesible, a.activa,
       a.edificio_id AS edificioId, e.codigo AS edificioCodigo, e.nombre AS edificioNombre,
       e.recinto_id AS recintoId, r.codigo AS recintoCodigo, r.nombre AS recintoNombre, r.ciudad,
       IFNULL(e.latitud, r.latitud) AS latitud,
       IFNULL(e.longitud, r.longitud) AS longitud
FROM aulas a
JOIN edificios e ON e.id = a.edificio_id
JOIN recintos r ON r.id = e.recinto_id $$

DROP PROCEDURE IF EXISTS sp_validar_coordenadas $$
CREATE PROCEDURE sp_validar_coordenadas(IN p_latitud DECIMAL(10,7), IN p_longitud DECIMAL(10,7))
BEGIN
    IF p_latitud IS NOT NULL AND (p_latitud < -90 OR p_latitud > 90) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La latitud debe estar entre -90 y 90';
    END IF;
    IF p_longitud IS NOT NULL AND (p_longitud < -180 OR p_longitud > 180) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La longitud debe estar entre -180 y 180';
    END IF;
END $$

-- =====================================================================
-- RECINTOS
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_recinto_listar $$
CREATE PROCEDURE sp_recinto_listar(IN p_buscar VARCHAR(80), IN p_solo_activos TINYINT)
BEGIN
    SELECT * FROM v_recintos
    WHERE (p_solo_activos IS NULL OR p_solo_activos = 0 OR activo = 1)
      AND (p_buscar IS NULL OR p_buscar = '' OR nombre LIKE CONCAT('%', p_buscar, '%')
           OR ciudad LIKE CONCAT('%', p_buscar, '%') OR provincia LIKE CONCAT('%', p_buscar, '%')
           OR codigo LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY esPrincipal DESC, nombre;
END $$

DROP PROCEDURE IF EXISTS sp_recinto_obtener $$
CREATE PROCEDURE sp_recinto_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_recintos WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_recinto_crear $$
CREATE PROCEDURE sp_recinto_crear(
    IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(120), IN p_direccion VARCHAR(200), IN p_ciudad VARCHAR(80),
    IN p_provincia VARCHAR(80), IN p_telefono VARCHAR(20), IN p_email VARCHAR(120), IN p_horario VARCHAR(200),
    IN p_descripcion TEXT, IN p_latitud DECIMAL(10,7), IN p_longitud DECIMAL(10,7), IN p_es_principal TINYINT, IN p_activo TINYINT)
BEGIN
    CALL sp_validar_coordenadas(p_latitud, p_longitud);
    IF EXISTS (SELECT 1 FROM recintos WHERE codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un recinto con ese código';
    END IF;
    IF IFNULL(p_es_principal, 0) = 1 THEN
        UPDATE recintos SET es_principal = 0;
    END IF;
    INSERT INTO recintos (codigo, nombre, direccion, ciudad, provincia, telefono, email, horario, descripcion,
                          latitud, longitud, es_principal, activo)
    VALUES (UPPER(p_codigo), p_nombre, p_direccion, p_ciudad, NULLIF(p_provincia, ''), NULLIF(p_telefono, ''),
            NULLIF(p_email, ''), NULLIF(p_horario, ''), NULLIF(p_descripcion, ''), p_latitud, p_longitud,
            IFNULL(p_es_principal, 0), IFNULL(p_activo, 1));
    SELECT * FROM v_recintos WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_recinto_actualizar $$
CREATE PROCEDURE sp_recinto_actualizar(
    IN p_id BIGINT, IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(120), IN p_direccion VARCHAR(200), IN p_ciudad VARCHAR(80),
    IN p_provincia VARCHAR(80), IN p_telefono VARCHAR(20), IN p_email VARCHAR(120), IN p_horario VARCHAR(200),
    IN p_descripcion TEXT, IN p_latitud DECIMAL(10,7), IN p_longitud DECIMAL(10,7), IN p_es_principal TINYINT, IN p_activo TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM recintos WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El recinto no existe';
    END IF;
    CALL sp_validar_coordenadas(p_latitud, p_longitud);
    IF EXISTS (SELECT 1 FROM recintos WHERE codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otro recinto con ese código';
    END IF;
    IF IFNULL(p_es_principal, 0) = 1 THEN
        UPDATE recintos SET es_principal = 0 WHERE id <> p_id;
    END IF;
    UPDATE recintos
    SET codigo = UPPER(p_codigo), nombre = p_nombre, direccion = p_direccion, ciudad = p_ciudad,
        provincia = NULLIF(p_provincia, ''), telefono = NULLIF(p_telefono, ''), email = NULLIF(p_email, ''),
        horario = NULLIF(p_horario, ''), descripcion = NULLIF(p_descripcion, ''), latitud = p_latitud,
        longitud = p_longitud, es_principal = IFNULL(p_es_principal, 0), activo = IFNULL(p_activo, 1)
    WHERE id = p_id;
    SELECT * FROM v_recintos WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_recinto_eliminar $$
CREATE PROCEDURE sp_recinto_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM recintos WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El recinto no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM edificios WHERE recinto_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El recinto tiene edificios: elimínalos primero o desactívalo';
    END IF;
    DELETE FROM recintos WHERE id = p_id;
END $$

-- Recintos activos ordenados por distancia a un punto (p. ej. la ubicación del estudiante)
DROP PROCEDURE IF EXISTS sp_recinto_cercanos $$
CREATE PROCEDURE sp_recinto_cercanos(IN p_latitud DECIMAL(10,7), IN p_longitud DECIMAL(10,7), IN p_limite INT)
BEGIN
    CALL sp_validar_coordenadas(p_latitud, p_longitud);
    SELECT vr.*,
           ROUND(ST_Distance_Sphere(POINT(p_longitud, p_latitud), POINT(vr.longitud, vr.latitud)) / 1000, 2) AS distanciaKm
    FROM v_recintos vr
    WHERE vr.activo = 1
    ORDER BY distanciaKm
    LIMIT p_limite;
END $$

-- =====================================================================
-- EDIFICIOS
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_edificio_listar $$
CREATE PROCEDURE sp_edificio_listar(IN p_recinto_id BIGINT)
BEGIN
    SELECT * FROM v_edificios
    WHERE p_recinto_id IS NULL OR recintoId = p_recinto_id
    ORDER BY recintoNombre, codigo;
END $$

DROP PROCEDURE IF EXISTS sp_edificio_obtener $$
CREATE PROCEDURE sp_edificio_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_edificios WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_edificio_crear $$
CREATE PROCEDURE sp_edificio_crear(
    IN p_recinto_id BIGINT, IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(120), IN p_descripcion VARCHAR(255),
    IN p_pisos INT, IN p_latitud DECIMAL(10,7), IN p_longitud DECIMAL(10,7), IN p_activo TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM recintos WHERE id = p_recinto_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El recinto no existe';
    END IF;
    CALL sp_validar_coordenadas(p_latitud, p_longitud);
    IF EXISTS (SELECT 1 FROM edificios WHERE recinto_id = p_recinto_id AND codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un edificio con ese código en el recinto';
    END IF;
    INSERT INTO edificios (recinto_id, codigo, nombre, descripcion, pisos, latitud, longitud, activo)
    VALUES (p_recinto_id, UPPER(p_codigo), p_nombre, NULLIF(p_descripcion, ''), IFNULL(p_pisos, 1), p_latitud, p_longitud,
            IFNULL(p_activo, 1));
    SELECT * FROM v_edificios WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_edificio_actualizar $$
CREATE PROCEDURE sp_edificio_actualizar(
    IN p_id BIGINT, IN p_recinto_id BIGINT, IN p_codigo VARCHAR(10), IN p_nombre VARCHAR(120), IN p_descripcion VARCHAR(255),
    IN p_pisos INT, IN p_latitud DECIMAL(10,7), IN p_longitud DECIMAL(10,7), IN p_activo TINYINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM edificios WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El edificio no existe';
    END IF;
    CALL sp_validar_coordenadas(p_latitud, p_longitud);
    IF EXISTS (SELECT 1 FROM edificios WHERE recinto_id = p_recinto_id AND codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otro edificio con ese código en el recinto';
    END IF;
    UPDATE edificios
    SET recinto_id = p_recinto_id, codigo = UPPER(p_codigo), nombre = p_nombre, descripcion = NULLIF(p_descripcion, ''),
        pisos = IFNULL(p_pisos, 1), latitud = p_latitud, longitud = p_longitud, activo = IFNULL(p_activo, 1)
    WHERE id = p_id;
    SELECT * FROM v_edificios WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_edificio_eliminar $$
CREATE PROCEDURE sp_edificio_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM edificios WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El edificio no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM aulas WHERE edificio_id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'El edificio tiene aulas: elimínalas primero o desactívalo';
    END IF;
    DELETE FROM edificios WHERE id = p_id;
END $$

-- =====================================================================
-- AULAS
-- =====================================================================
DROP PROCEDURE IF EXISTS sp_aula_buscar $$
CREATE PROCEDURE sp_aula_buscar(
    IN p_buscar VARCHAR(80), IN p_recinto_id BIGINT, IN p_edificio_id BIGINT, IN p_tipo VARCHAR(20),
    IN p_capacidad_min INT, IN p_solo_activas TINYINT)
BEGIN
    SELECT * FROM v_aulas
    WHERE (p_recinto_id IS NULL OR recintoId = p_recinto_id)
      AND (p_edificio_id IS NULL OR edificioId = p_edificio_id)
      AND (p_tipo IS NULL OR p_tipo = '' OR tipo = p_tipo)
      AND (p_capacidad_min IS NULL OR capacidad >= p_capacidad_min)
      AND (p_solo_activas IS NULL OR p_solo_activas = 0 OR activa = 1)
      AND (p_buscar IS NULL OR p_buscar = '' OR codigo LIKE CONCAT('%', p_buscar, '%')
           OR nombre LIKE CONCAT('%', p_buscar, '%') OR recursos LIKE CONCAT('%', p_buscar, '%')
           OR edificioNombre LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY recintoNombre, edificioCodigo, codigo;
END $$

DROP PROCEDURE IF EXISTS sp_aula_obtener $$
CREATE PROCEDURE sp_aula_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_aulas WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_aula_crear $$
CREATE PROCEDURE sp_aula_crear(
    IN p_edificio_id BIGINT, IN p_codigo VARCHAR(12), IN p_nombre VARCHAR(120), IN p_tipo VARCHAR(20), IN p_capacidad INT,
    IN p_piso INT, IN p_recursos VARCHAR(255), IN p_accesible TINYINT, IN p_activa TINYINT)
BEGIN
    DECLARE v_pisos INT;
    SELECT pisos INTO v_pisos FROM edificios WHERE id = p_edificio_id;
    IF v_pisos IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El edificio no existe';
    END IF;
    IF p_piso < 0 OR p_piso > v_pisos THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El piso no existe en ese edificio';
    END IF;
    IF p_capacidad IS NULL OR p_capacidad < 1 OR p_capacidad > 1000 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La capacidad debe estar entre 1 y 1000';
    END IF;
    IF EXISTS (SELECT 1 FROM aulas WHERE edificio_id = p_edificio_id AND codigo = p_codigo) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un aula con ese código en el edificio';
    END IF;
    INSERT INTO aulas (edificio_id, codigo, nombre, tipo, capacidad, piso, recursos, accesible, activa)
    VALUES (p_edificio_id, UPPER(p_codigo), p_nombre, IFNULL(p_tipo, 'AULA'), p_capacidad, IFNULL(p_piso, 1),
            NULLIF(p_recursos, ''), IFNULL(p_accesible, 1), IFNULL(p_activa, 1));
    SELECT * FROM v_aulas WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_aula_actualizar $$
CREATE PROCEDURE sp_aula_actualizar(
    IN p_id BIGINT, IN p_edificio_id BIGINT, IN p_codigo VARCHAR(12), IN p_nombre VARCHAR(120), IN p_tipo VARCHAR(20),
    IN p_capacidad INT, IN p_piso INT, IN p_recursos VARCHAR(255), IN p_accesible TINYINT, IN p_activa TINYINT)
BEGIN
    DECLARE v_pisos INT;
    IF NOT EXISTS (SELECT 1 FROM aulas WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El aula no existe';
    END IF;
    SELECT pisos INTO v_pisos FROM edificios WHERE id = p_edificio_id;
    IF v_pisos IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El edificio no existe';
    END IF;
    IF p_piso < 0 OR p_piso > v_pisos THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'El piso no existe en ese edificio';
    END IF;
    IF p_capacidad IS NULL OR p_capacidad < 1 OR p_capacidad > 1000 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'La capacidad debe estar entre 1 y 1000';
    END IF;
    IF EXISTS (SELECT 1 FROM aulas WHERE edificio_id = p_edificio_id AND codigo = p_codigo AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe otra aula con ese código en el edificio';
    END IF;
    UPDATE aulas
    SET edificio_id = p_edificio_id, codigo = UPPER(p_codigo), nombre = p_nombre, tipo = IFNULL(p_tipo, 'AULA'),
        capacidad = p_capacidad, piso = IFNULL(p_piso, 1), recursos = NULLIF(p_recursos, ''),
        accesible = IFNULL(p_accesible, 1), activa = IFNULL(p_activa, 1)
    WHERE id = p_id;
    SELECT * FROM v_aulas WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_aula_eliminar $$
CREATE PROCEDURE sp_aula_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM aulas WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El aula no existe';
    END IF;
    DELETE FROM aulas WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_campus_resumen $$
CREATE PROCEDURE sp_campus_resumen()
BEGIN
    SELECT (SELECT COUNT(*) FROM recintos WHERE activo = 1) AS recintos,
           (SELECT COUNT(*) FROM edificios WHERE activo = 1) AS edificios,
           (SELECT COUNT(*) FROM aulas WHERE activa = 1) AS aulas,
           (SELECT COUNT(*) FROM aulas WHERE activa = 1 AND tipo = 'LABORATORIO') AS laboratorios,
           (SELECT IFNULL(SUM(capacidad), 0) FROM aulas WHERE activa = 1) AS capacidadTotal;
END $$

DELIMITER ;
