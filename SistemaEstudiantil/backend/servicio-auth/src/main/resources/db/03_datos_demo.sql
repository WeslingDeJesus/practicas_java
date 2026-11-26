-- =====================================================================
-- servicio-auth · DATOS DE EJEMPLO (solo si no hay usuarios)
-- Contraseña de todas las cuentas: demo1234 (hash BCrypt)
-- Los referencia_id coinciden con los docentes y estudiantes de sige_academico.
-- =====================================================================

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_demo_cargar $$
CREATE PROCEDURE sp_demo_cargar()
BEGIN
    DECLARE v_hash VARCHAR(100) DEFAULT '$2y$10$P39T4WUT4izT8KCgjh1S3u5puiwk20bR.ToiB0pZBQGdB3TApQ5ii';

    IF NOT EXISTS (SELECT 1 FROM usuarios) THEN
        INSERT INTO usuarios (usuario, password_hash, nombre, email, rol, referencia_id, debe_cambiar_password) VALUES
        ('admin',      v_hash, 'Administración Académica',        'registro@uvd.example',        'ADMIN',   NULL, 0),
        ('registro',   v_hash, 'Oficina de Registro',             'registro2@uvd.example',       'ADMIN',   NULL, 0),
        -- Docentes (referencia = docentes.id)
        ('jmartinez',  v_hash, 'Juan Carlos Martínez Peña',       'jmartinez@uvd.example',       'DOCENTE', 1, 0),
        ('msantos',    v_hash, 'María Elena Santos Reyes',        'msantos@uvd.example',         'DOCENTE', 2, 0),
        ('pguzman',    v_hash, 'Pedro Antonio Guzmán Díaz',       'pguzman@uvd.example',         'DOCENTE', 3, 0),
        ('lfernandez', v_hash, 'Laura Patricia Fernández Cruz',   'lfernandez@uvd.example',      'DOCENTE', 4, 0),
        ('rjimenez',   v_hash, 'Ramón Alberto Jiménez Vargas',    'rjimenez@uvd.example',        'DOCENTE', 5, 0),
        ('calmonte',   v_hash, 'Carmen Rosa Almonte Peralta',     'calmonte@uvd.example',        'DOCENTE', 6, 0),
        ('ftaveras',   v_hash, 'Francisco Javier Taveras Núñez',  'ftaveras@uvd.example',        'DOCENTE', 7, 0),
        ('ybatista',   v_hash, 'Yolanda Mercedes Batista Rosario','ybatista@uvd.example',        'DOCENTE', 8, 0),
        ('hvaldez',    v_hash, 'Héctor Manuel Valdez Ureña',      'hvaldez@uvd.example',         'DOCENTE', 9, 0),
        ('prosario',   v_hash, 'Patricia Altagracia Rosario Encarnación', 'prosario@uvd.example','DOCENTE', 10, 0),
        -- Estudiantes (usuario = matrícula, referencia = estudiantes.id)
        ('2026-0101',  v_hash, 'Ana María Rodríguez Pérez',       'ana.rodriguez@est.uvd.example',     'ESTUDIANTE', 1, 0),
        ('2025-0102',  v_hash, 'Carlos Eduardo Gómez Herrera',    'carlos.gomez@est.uvd.example',      'ESTUDIANTE', 2, 0),
        ('2025-0103',  v_hash, 'Luisa Fernanda Castillo Mejía',   'luisa.castillo@est.uvd.example',    'ESTUDIANTE', 3, 0),
        ('2025-0104',  v_hash, 'José Miguel Ramírez Polanco',     'jose.ramirez@est.uvd.example',      'ESTUDIANTE', 4, 0),
        ('2026-0105',  v_hash, 'Valentina Sánchez Ortiz',         'valentina.sanchez@est.uvd.example', 'ESTUDIANTE', 5, 0),
        ('2026-0106',  v_hash, 'Miguel Ángel Familia Rosario',    'miguel.familia@est.uvd.example',    'ESTUDIANTE', 6, 0),
        ('2026-0107',  v_hash, 'Daniela Alejandra Peña Medina',   'daniela.pena@est.uvd.example',      'ESTUDIANTE', 7, 0),
        ('2026-0108',  v_hash, 'Andrés Felipe Tejada Cabrera',    'andres.tejada@est.uvd.example',     'ESTUDIANTE', 8, 0),
        ('2026-0109',  v_hash, 'Gabriela Nicole Hernández Abreu', 'gabriela.hernandez@est.uvd.example','ESTUDIANTE', 9, 0),
        ('2026-0110',  v_hash, 'Kevin Antonio Brito Mateo',       'kevin.brito@est.uvd.example',       'ESTUDIANTE', 10, 0),
        ('2026-0111',  v_hash, 'Sofía Isabel Marte Guerrero',     'sofia.marte@est.uvd.example',       'ESTUDIANTE', 11, 0),
        ('2025-0112',  v_hash, 'Rafael Ernesto Cuevas Lora',      'rafael.cuevas@est.uvd.example',     'ESTUDIANTE', 12, 0);
    END IF;
END $$

DELIMITER ;

CALL sp_demo_cargar();
