-- Script de ejemplo con el mismo formato que usan los microservicios
ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

DELIMITER $$

CREATE OR REPLACE VIEW v_prueba AS
SELECT 1 AS uno $$

DROP PROCEDURE IF EXISTS sp_prueba $$
CREATE PROCEDURE sp_prueba(IN p_id BIGINT)
BEGIN
    IF p_id IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 5400, MESSAGE_TEXT = 'Falta el id; revisa la solicitud';
    END IF;
    SELECT p_id AS id;
END $$

DELIMITER ;

CALL sp_prueba(1);
