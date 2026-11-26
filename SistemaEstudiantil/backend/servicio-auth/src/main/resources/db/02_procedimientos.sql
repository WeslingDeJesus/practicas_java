-- =====================================================================
-- servicio-auth · base sige_auth · VISTA Y PROCEDIMIENTOS ALMACENADOS
-- Errores de negocio: SIGNAL SQLSTATE '45000' con MYSQL_ERRNO
--   5400 datos no válidos · 5404 no existe · 5409 regla de negocio
-- =====================================================================

ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

DELIMITER $$

-- Columnas públicas de un usuario (sin el hash de la contraseña), con alias para el JSON
CREATE OR REPLACE VIEW v_usuarios AS
SELECT u.id,
       u.usuario,
       u.nombre,
       u.email,
       u.rol,
       u.referencia_id                                    AS referenciaId,
       u.activo                                           AS activo,
       u.debe_cambiar_password                            AS debeCambiarPassword,
       u.intentos_fallidos                                AS intentosFallidos,
       u.bloqueado_hasta                                  AS bloqueadoHasta,
       (u.bloqueado_hasta IS NOT NULL AND u.bloqueado_hasta > NOW()) AS bloqueado,
       u.ultimo_acceso                                    AS ultimoAcceso,
       u.creado_en                                        AS creadoEn
FROM usuarios u $$

-- ---------------------------------------------------------------------
-- CRUD de usuarios
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_usuario_listar $$
CREATE PROCEDURE sp_usuario_listar(IN p_buscar VARCHAR(80), IN p_rol VARCHAR(20))
BEGIN
    SELECT *
    FROM v_usuarios
    WHERE (p_rol IS NULL OR p_rol = '' OR rol = p_rol)
      AND (p_buscar IS NULL OR p_buscar = ''
           OR usuario LIKE CONCAT('%', p_buscar, '%')
           OR nombre  LIKE CONCAT('%', p_buscar, '%')
           OR email   LIKE CONCAT('%', p_buscar, '%'))
    ORDER BY FIELD(rol, 'ADMIN', 'DOCENTE', 'ESTUDIANTE'), nombre;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_obtener $$
CREATE PROCEDURE sp_usuario_obtener(IN p_id BIGINT)
BEGIN
    SELECT * FROM v_usuarios WHERE id = p_id;
END $$

-- Para el inicio de sesión: incluye el hash
DROP PROCEDURE IF EXISTS sp_usuario_por_nombre $$
CREATE PROCEDURE sp_usuario_por_nombre(IN p_usuario VARCHAR(40))
BEGIN
    SELECT v.*, u.password_hash AS passwordHash
    FROM v_usuarios v
    JOIN usuarios u ON u.id = v.id
    WHERE u.usuario = p_usuario;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_por_referencia $$
CREATE PROCEDURE sp_usuario_por_referencia(IN p_rol VARCHAR(20), IN p_referencia_id BIGINT)
BEGIN
    SELECT * FROM v_usuarios WHERE rol = p_rol AND referenciaId = p_referencia_id;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_crear $$
CREATE PROCEDURE sp_usuario_crear(
    IN p_usuario VARCHAR(40), IN p_password_hash VARCHAR(100), IN p_nombre VARCHAR(120),
    IN p_email VARCHAR(120), IN p_rol VARCHAR(20), IN p_referencia_id BIGINT, IN p_debe_cambiar TINYINT)
BEGIN
    IF EXISTS (SELECT 1 FROM usuarios WHERE usuario = p_usuario) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Ya existe un usuario con ese nombre de usuario';
    END IF;
    IF p_rol <> 'ADMIN' AND p_referencia_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Las cuentas de estudiante y docente deben estar vinculadas a su ficha';
    END IF;
    IF p_referencia_id IS NOT NULL AND EXISTS (SELECT 1 FROM usuarios WHERE rol = p_rol AND referencia_id = p_referencia_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Esa persona ya tiene una cuenta de usuario';
    END IF;

    INSERT INTO usuarios (usuario, password_hash, nombre, email, rol, referencia_id, debe_cambiar_password)
    VALUES (p_usuario, p_password_hash, p_nombre, NULLIF(p_email, ''), p_rol,
            IF(p_rol = 'ADMIN', NULL, p_referencia_id), IFNULL(p_debe_cambiar, 1));

    SELECT * FROM v_usuarios WHERE id = LAST_INSERT_ID();
END $$

DROP PROCEDURE IF EXISTS sp_usuario_actualizar $$
CREATE PROCEDURE sp_usuario_actualizar(
    IN p_id BIGINT, IN p_nombre VARCHAR(120), IN p_email VARCHAR(120), IN p_rol VARCHAR(20),
    IN p_referencia_id BIGINT, IN p_activo TINYINT)
BEGIN
    DECLARE v_rol_actual VARCHAR(20);
    SELECT rol INTO v_rol_actual FROM usuarios WHERE id = p_id;
    IF v_rol_actual IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El usuario no existe';
    END IF;
    -- Siempre debe quedar al menos un administrador activo
    IF v_rol_actual = 'ADMIN' AND (p_rol <> 'ADMIN' OR p_activo = 0)
       AND NOT EXISTS (SELECT 1 FROM usuarios WHERE rol = 'ADMIN' AND activo = 1 AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Debe quedar al menos un administrador activo';
    END IF;
    IF p_rol <> 'ADMIN' AND p_referencia_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Las cuentas de estudiante y docente deben estar vinculadas a su ficha';
    END IF;
    IF p_referencia_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM usuarios WHERE rol = p_rol AND referencia_id = p_referencia_id AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Esa persona ya tiene otra cuenta de usuario';
    END IF;

    UPDATE usuarios
    SET nombre = p_nombre,
        email = NULLIF(p_email, ''),
        rol = p_rol,
        referencia_id = IF(p_rol = 'ADMIN', NULL, p_referencia_id),
        activo = p_activo
    WHERE id = p_id;

    SELECT * FROM v_usuarios WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_eliminar $$
CREATE PROCEDURE sp_usuario_eliminar(IN p_id BIGINT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM usuarios WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El usuario no existe';
    END IF;
    IF EXISTS (SELECT 1 FROM usuarios WHERE id = p_id AND rol = 'ADMIN')
       AND NOT EXISTS (SELECT 1 FROM usuarios WHERE rol = 'ADMIN' AND activo = 1 AND id <> p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5409, MESSAGE_TEXT = 'Debe quedar al menos un administrador activo';
    END IF;
    DELETE FROM usuarios WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_resumen $$
CREATE PROCEDURE sp_usuario_resumen()
BEGIN
    SELECT COUNT(*)                                           AS total,
           SUM(rol = 'ESTUDIANTE')                            AS estudiantes,
           SUM(rol = 'DOCENTE')                               AS docentes,
           SUM(rol = 'ADMIN')                                 AS administradores,
           SUM(activo = 0)                                    AS inactivos,
           SUM(bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()) AS bloqueados
    FROM usuarios;
END $$

-- ---------------------------------------------------------------------
-- Contraseñas, intentos fallidos y bloqueos
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_usuario_cambiar_password $$
CREATE PROCEDURE sp_usuario_cambiar_password(IN p_id BIGINT, IN p_password_hash VARCHAR(100), IN p_debe_cambiar TINYINT)
BEGIN
    UPDATE usuarios
    SET password_hash = p_password_hash,
        debe_cambiar_password = p_debe_cambiar,
        intentos_fallidos = 0,
        bloqueado_hasta = NULL
    WHERE id = p_id;
    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El usuario no existe';
    END IF;
    SELECT * FROM v_usuarios WHERE id = p_id;
END $$

-- Suma un intento fallido; al llegar al máximo bloquea la cuenta durante p_minutos
DROP PROCEDURE IF EXISTS sp_usuario_login_fallido $$
CREATE PROCEDURE sp_usuario_login_fallido(IN p_id BIGINT, IN p_maximo INT, IN p_minutos INT)
BEGIN
    UPDATE usuarios
    SET intentos_fallidos = intentos_fallidos + 1
    WHERE id = p_id;

    UPDATE usuarios
    SET bloqueado_hasta = DATE_ADD(NOW(), INTERVAL p_minutos MINUTE),
        intentos_fallidos = 0
    WHERE id = p_id AND intentos_fallidos >= p_maximo;

    SELECT v.*, GREATEST(p_maximo - v.intentosFallidos, 0) AS intentosRestantes
    FROM v_usuarios v WHERE v.id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_login_exitoso $$
CREATE PROCEDURE sp_usuario_login_exitoso(IN p_id BIGINT)
BEGIN
    UPDATE usuarios
    SET intentos_fallidos = 0, bloqueado_hasta = NULL, ultimo_acceso = NOW()
    WHERE id = p_id;
END $$

DROP PROCEDURE IF EXISTS sp_usuario_desbloquear $$
CREATE PROCEDURE sp_usuario_desbloquear(IN p_id BIGINT)
BEGIN
    UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = p_id;
    IF ROW_COUNT() = 0 AND NOT EXISTS (SELECT 1 FROM usuarios WHERE id = p_id) THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5404, MESSAGE_TEXT = 'El usuario no existe';
    END IF;
    SELECT * FROM v_usuarios WHERE id = p_id;
END $$

-- ---------------------------------------------------------------------
-- Bitácora de accesos
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_acceso_registrar $$
CREATE PROCEDURE sp_acceso_registrar(
    IN p_usuario_id BIGINT, IN p_usuario VARCHAR(40), IN p_evento VARCHAR(20), IN p_ip VARCHAR(45), IN p_detalle VARCHAR(200))
BEGIN
    INSERT INTO bitacora_accesos (usuario_id, usuario, evento, ip, detalle)
    VALUES (p_usuario_id, LEFT(p_usuario, 40), p_evento, p_ip, LEFT(p_detalle, 200));
END $$

DROP PROCEDURE IF EXISTS sp_acceso_listar $$
CREATE PROCEDURE sp_acceso_listar(IN p_limite INT)
BEGIN
    SELECT b.id, b.usuario_id AS usuarioId, b.usuario, u.nombre, b.evento, b.ip, b.detalle, b.fecha
    FROM bitacora_accesos b
    LEFT JOIN usuarios u ON u.id = b.usuario_id
    ORDER BY b.fecha DESC, b.id DESC
    LIMIT p_limite;
END $$

DELIMITER ;
