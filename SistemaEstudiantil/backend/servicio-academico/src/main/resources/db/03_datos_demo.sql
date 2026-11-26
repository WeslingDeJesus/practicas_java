-- =====================================================================
-- servicio-academico · DATOS DE EJEMPLO (solo si no hay carreras)
-- Universidad del Valle Dorado (institución ficticia)
--
-- Períodos: 2025-3, 2026-1, 2026-2 (cerrados) · 2026-3 (en curso) · 2027-1 (inscripción abierta)
-- Cohortes: ingreso 2025-3, 2026-1 y 2026-2. Cada estudiante cursa el pensum de su carrera
-- período a período; las secciones, inscripciones y notas se generan a partir de eso.
-- Los ids de recintos/aulas coinciden con sige_campus y los de docentes/estudiantes con sige_auth.
-- =====================================================================

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_demo_cargar $$
CREATE PROCEDURE sp_demo_cargar()
BEGIN
    IF NOT EXISTS (SELECT 1 FROM carreras) THEN

    -- -------------------------------------------------------------- carreras
    INSERT INTO carreras (id, codigo, nombre, facultad, titulo, creditos_totales, duracion_periodos, descripcion) VALUES
    (1, 'ISW', 'Ingeniería de Software', 'Facultad de Ingeniería y Tecnología', 'Ingeniero(a) de Software', 220, 12,
        'Forma profesionales capaces de analizar, diseñar, construir y mantener sistemas de software de calidad.'),
    (2, 'ADM', 'Administración de Empresas', 'Facultad de Ciencias Económicas y Empresariales', 'Licenciado(a) en Administración de Empresas', 200, 12,
        'Prepara gerentes y emprendedores para dirigir organizaciones con visión estratégica y ética.'),
    (3, 'PSI', 'Psicología Clínica', 'Facultad de Humanidades y Ciencias Sociales', 'Licenciado(a) en Psicología Clínica', 210, 12,
        'Forma psicólogos para la evaluación, diagnóstico e intervención en salud mental.'),
    (4, 'IND', 'Ingeniería Industrial', 'Facultad de Ingeniería y Tecnología', 'Ingeniero(a) Industrial', 225, 12,
        'Optimiza procesos productivos y de servicios mediante métodos cuantitativos y gestión de la calidad.');

    -- -------------------------------------------------------------- materias
    INSERT INTO materias (id, codigo, nombre, creditos, horas_teoricas, horas_practicas, descripcion) VALUES
    (1,  'MAT-101', 'Matemática Básica', 4, 3, 2, 'Álgebra, funciones y ecuaciones.'),
    (2,  'LET-101', 'Lengua Española I', 3, 3, 0, 'Comprensión lectora y redacción académica.'),
    (3,  'IDI-101', 'Inglés I', 3, 2, 2, 'Inglés básico comunicativo.'),
    (4,  'HUM-101', 'Orientación Universitaria', 2, 2, 0, 'Vida universitaria, reglamentos y técnicas de estudio.'),
    (5,  'MET-101', 'Metodología de la Investigación', 3, 3, 0, 'Método científico y elaboración de proyectos de investigación.'),
    (6,  'MAT-201', 'Cálculo I', 4, 3, 2, 'Límites, derivadas y aplicaciones.'),
    (7,  'IDI-102', 'Inglés II', 3, 2, 2, 'Inglés pre-intermedio.'),
    (8,  'EST-201', 'Estadística I', 4, 3, 2, 'Estadística descriptiva y probabilidad.'),
    (9,  'ISW-101', 'Introducción a la Programación', 4, 2, 4, 'Algoritmos y programación estructurada.'),
    (10, 'ISW-102', 'Programación Orientada a Objetos', 4, 2, 4, 'Clases, herencia, polimorfismo y colecciones en Java.'),
    (11, 'ISW-201', 'Estructuras de Datos', 4, 2, 4, 'Listas, pilas, colas, árboles, grafos y complejidad.'),
    (12, 'ISW-202', 'Base de Datos I', 4, 2, 4, 'Modelo relacional, SQL y procedimientos almacenados.'),
    (13, 'ISW-301', 'Ingeniería de Software I', 4, 3, 2, 'Requisitos, modelado UML y metodologías ágiles.'),
    (14, 'ISW-302', 'Desarrollo de Aplicaciones Web', 4, 2, 4, 'Frontend, APIs REST y microservicios.'),
    (15, 'ADM-101', 'Fundamentos de Administración', 3, 3, 0, 'Proceso administrativo y teoría organizacional.'),
    (16, 'CON-101', 'Contabilidad I', 4, 3, 2, 'Ciclo contable y estados financieros básicos.'),
    (17, 'ADM-201', 'Mercadeo I', 3, 3, 0, 'Mezcla de mercadeo y comportamiento del consumidor.'),
    (18, 'ECO-101', 'Microeconomía', 3, 3, 0, 'Oferta, demanda y estructura de mercados.'),
    (19, 'PSI-101', 'Psicología General', 3, 3, 0, 'Procesos psicológicos básicos.'),
    (20, 'PSI-201', 'Psicología del Desarrollo', 3, 3, 0, 'Desarrollo humano a lo largo del ciclo vital.'),
    (21, 'PSI-202', 'Psicometría', 4, 3, 2, 'Construcción y aplicación de pruebas psicológicas.'),
    (22, 'FIS-201', 'Física I', 4, 3, 2, 'Mecánica clásica.'),
    (23, 'IND-101', 'Introducción a la Ingeniería Industrial', 3, 3, 0, 'Campo de acción y herramientas de la ingeniería industrial.'),
    (24, 'IND-201', 'Procesos de Manufactura', 4, 3, 2, 'Procesos de transformación y control de calidad.'),
    (25, 'MAT-202', 'Cálculo II', 4, 3, 2, 'Integrales y series.'),
    (26, 'HUM-201', 'Ética Profesional', 2, 2, 0, 'Ética, deontología y responsabilidad social.'),
    (27, 'ISW-401', 'Sistemas Operativos', 4, 3, 2, 'Procesos, memoria, archivos y concurrencia.'),
    (28, 'ISW-402', 'Redes de Computadoras', 4, 3, 2, 'Modelo TCP/IP, enrutamiento y seguridad.'),
    (29, 'ADM-301', 'Finanzas Corporativas', 4, 3, 2, 'Valor del dinero en el tiempo y decisiones de inversión.'),
    (30, 'PSI-301', 'Psicología Social', 3, 3, 0, 'Influencia social, actitudes y grupos.'),
    (31, 'IND-301', 'Investigación de Operaciones', 4, 3, 2, 'Programación lineal y modelos de optimización.');

    INSERT INTO prerrequisitos (materia_id, prerrequisito_id) VALUES
    (6, 1), (7, 3), (8, 1), (10, 9), (11, 10), (12, 10), (13, 11), (13, 12), (14, 12), (16, 1), (17, 15),
    (18, 1), (20, 19), (21, 8), (21, 19), (22, 6), (24, 23), (25, 6), (27, 11), (28, 11), (29, 16), (30, 20), (31, 25);

    INSERT INTO pensum (carrera_id, materia_id, periodo_sugerido) VALUES
    -- Ingeniería de Software
    (1, 1, 1), (1, 2, 1), (1, 3, 1), (1, 4, 1), (1, 9, 1),
    (1, 6, 2), (1, 7, 2), (1, 10, 2), (1, 5, 2),
    (1, 11, 3), (1, 12, 3), (1, 8, 3),
    (1, 13, 4), (1, 14, 4), (1, 25, 4), (1, 26, 4),
    (1, 27, 5), (1, 28, 5),
    -- Administración de Empresas
    (2, 1, 1), (2, 2, 1), (2, 3, 1), (2, 4, 1), (2, 15, 1),
    (2, 16, 2), (2, 7, 2), (2, 18, 2), (2, 5, 2),
    (2, 17, 3), (2, 8, 3),
    (2, 26, 4),
    (2, 29, 5),
    -- Psicología Clínica
    (3, 2, 1), (3, 3, 1), (3, 4, 1), (3, 19, 1), (3, 1, 1),
    (3, 20, 2), (3, 7, 2), (3, 5, 2),
    (3, 8, 3), (3, 26, 3),
    (3, 21, 4),
    (3, 30, 5),
    -- Ingeniería Industrial
    (4, 1, 1), (4, 2, 1), (4, 3, 1), (4, 4, 1), (4, 23, 1),
    (4, 6, 2), (4, 7, 2), (4, 5, 2),
    (4, 22, 3), (4, 25, 3), (4, 8, 3),
    (4, 24, 4), (4, 26, 4),
    (4, 31, 5);

    -- -------------------------------------------------------------- períodos
    INSERT INTO periodos (id, codigo, nombre, fecha_inicio, fecha_fin, inicio_inscripcion, fin_inscripcion, fecha_limite_retiro, estado, actual) VALUES
    (1, '2025-3', 'Septiembre - Diciembre 2025', '2025-09-01', '2025-12-13', '2025-08-04', '2025-08-29', '2025-11-07', 'CERRADO', 0),
    (2, '2026-1', 'Enero - Abril 2026',          '2026-01-12', '2026-04-25', '2025-12-01', '2026-01-09', '2026-03-20', 'CERRADO', 0),
    (3, '2026-2', 'Mayo - Agosto 2026',          '2026-05-11', '2026-08-22', '2026-04-13', '2026-05-08', '2026-07-17', 'CERRADO', 0),
    (4, '2026-3', 'Septiembre - Diciembre 2026', '2026-09-07', '2026-12-19', '2026-08-03', '2026-09-04', '2026-11-13', 'EN_CURSO', 1),
    (5, '2027-1', 'Enero - Abril 2027',          '2027-01-11', '2027-04-24', '2026-11-16', '2027-01-08', '2027-03-19', 'INSCRIPCION', 0);

    -- -------------------------------------------------------------- docentes
    INSERT INTO docentes (id, codigo, cedula, nombres, apellidos, email, telefono, especialidad, grado_academico) VALUES
    (1,  'D-001', '001-0456789-1', 'Juan Carlos', 'Martínez Peña',       'jmartinez@uvd.example',  '809-555-0101', 'Matemáticas', 'Maestría'),
    (2,  'D-002', '001-0567890-2', 'María Elena', 'Santos Reyes',        'msantos@uvd.example',    '809-555-0102', 'Programación y algoritmos', 'Maestría'),
    (3,  'D-003', '031-0678901-3', 'Pedro Antonio', 'Guzmán Díaz',       'pguzman@uvd.example',    '809-555-0103', 'Bases de datos e ingeniería de software', 'Doctorado'),
    (4,  'D-004', '001-0789012-4', 'Laura Patricia', 'Fernández Cruz',   'lfernandez@uvd.example', '809-555-0104', 'Inglés como lengua extranjera', 'Maestría'),
    (5,  'D-005', '001-0890123-5', 'Ramón Alberto', 'Jiménez Vargas',    'rjimenez@uvd.example',   '809-555-0105', 'Administración y finanzas', 'Maestría'),
    (6,  'D-006', '031-0901234-6', 'Carmen Rosa', 'Almonte Peralta',     'calmonte@uvd.example',   '809-555-0106', 'Psicología clínica', 'Doctorado'),
    (7,  'D-007', '001-1012345-7', 'Francisco Javier', 'Taveras Núñez',  'ftaveras@uvd.example',   '809-555-0107', 'Física y estadística', 'Maestría'),
    (8,  'D-008', '001-1123456-8', 'Yolanda Mercedes', 'Batista Rosario','ybatista@uvd.example',   '809-555-0108', 'Lengua y literatura', 'Licenciatura'),
    (9,  'D-009', '037-1234567-9', 'Héctor Manuel', 'Valdez Ureña',      'hvaldez@uvd.example',    '809-555-0109', 'Humanidades y metodología', 'Maestría'),
    (10, 'D-010', '026-1345678-0', 'Patricia Altagracia', 'Rosario Encarnación', 'prosario@uvd.example', '809-555-0110', 'Ingeniería industrial', 'Maestría');

    -- -------------------------------------------------------------- estudiantes (los 12 con cuenta de usuario)
    INSERT INTO estudiantes (id, matricula, cedula, nombres, apellidos, fecha_nacimiento, sexo, email, telefono, direccion,
                             carrera_id, recinto_id, recinto_nombre, periodo_ingreso_id) VALUES
    (1,  '2026-0101', '402-2345678-1', 'Ana María', 'Rodríguez Pérez',     '2006-03-14', 'F', 'ana.rodriguez@est.uvd.example',     '829-555-1001', 'Los Prados, Santo Domingo',        1, 1, 'Recinto Santo Domingo (Sede Central)', 2),
    (2,  '2025-0102', '402-2456789-2', 'Carlos Eduardo', 'Gómez Herrera',  '2005-07-22', 'M', 'carlos.gomez@est.uvd.example',      '829-555-1002', 'Ensanche Naco, Santo Domingo',     1, 1, 'Recinto Santo Domingo (Sede Central)', 1),
    (3,  '2025-0103', '402-2567890-3', 'Luisa Fernanda', 'Castillo Mejía', '2005-11-02', 'F', 'luisa.castillo@est.uvd.example',    '829-555-1003', 'Los Jardines, Santiago',           2, 2, 'Recinto Santiago', 1),
    (4,  '2025-0104', '402-2678901-4', 'José Miguel', 'Ramírez Polanco',   '2004-09-30', 'M', 'jose.ramirez@est.uvd.example',      '829-555-1004', 'Villa Mella, Santo Domingo Norte', 4, 1, 'Recinto Santo Domingo (Sede Central)', 1),
    (5,  '2026-0105', '402-2789012-5', 'Valentina', 'Sánchez Ortiz',       '2006-01-19', 'F', 'valentina.sanchez@est.uvd.example', '829-555-1005', 'Cerros de Gurabo, Santiago',       3, 2, 'Recinto Santiago', 2),
    (6,  '2026-0106', '402-2890123-6', 'Miguel Ángel', 'Familia Rosario',  '2005-05-05', 'M', 'miguel.familia@est.uvd.example',    '829-555-1006', 'Reparto Peralta, Santiago',        1, 2, 'Recinto Santiago', 2),
    (7,  '2026-0107', '402-2901234-7', 'Daniela Alejandra', 'Peña Medina', '2006-08-11', 'F', 'daniela.pena@est.uvd.example',      '829-555-1007', 'Bella Vista, Santo Domingo',       2, 1, 'Recinto Santo Domingo (Sede Central)', 2),
    (8,  '2026-0108', '402-3012345-8', 'Andrés Felipe', 'Tejada Cabrera',  '2006-12-01', 'M', 'andres.tejada@est.uvd.example',     '829-555-1008', 'Villa Verde, La Romana',           4, 3, 'Recinto La Romana', 3),
    (9,  '2026-0109', '402-3123456-9', 'Gabriela Nicole', 'Hernández Abreu','2007-02-27','F', 'gabriela.hernandez@est.uvd.example','829-555-1009', 'Gazcue, Santo Domingo',            3, 1, 'Recinto Santo Domingo (Sede Central)', 3),
    (10, '2026-0110', '402-3234567-0', 'Kevin Antonio', 'Brito Mateo',     '2006-10-15', 'M', 'kevin.brito@est.uvd.example',       '829-555-1010', 'Torre Alta, Puerto Plata',         1, 4, 'Recinto Puerto Plata', 3),
    (11, '2026-0111', '402-3345678-1', 'Sofía Isabel', 'Marte Guerrero',   '2007-04-08', 'F', 'sofia.marte@est.uvd.example',       '829-555-1011', 'Arroyo Hondo, Santo Domingo',      2, 1, 'Recinto Santo Domingo (Sede Central)', 3),
    (12, '2025-0112', '402-3456789-2', 'Rafael Ernesto', 'Cuevas Lora',    '2005-06-23', 'M', 'rafael.cuevas@est.uvd.example',     '829-555-1012', 'Alma Rosa, Santo Domingo Este',    1, 1, 'Recinto Santo Domingo (Sede Central)', 1);

    -- -------------------------------------------------------------- 36 estudiantes más (sin cuenta: se crea desde la ficha)
    INSERT INTO estudiantes (id, matricula, cedula, nombres, apellidos, fecha_nacimiento, sexo, email, telefono, direccion,
                             carrera_id, recinto_id, recinto_nombre, periodo_ingreso_id)
    WITH RECURSIVE n (i) AS (SELECT 13 UNION ALL SELECT i + 1 FROM n WHERE i < 48)
    SELECT i,
           CONCAT(IF(MOD(i, 3) = 0, '2025', '2026'), '-', LPAD(100 + i, 4, '0')),
           CONCAT('402-', LPAD(4000000 + MOD(i * 7919, 999999), 7, '0'), '-', MOD(i, 10)),
           IF(MOD(i, 2) = 0,
              ELT(1 + MOD(i * 7, 12), 'María José', 'Camila', 'Paola', 'Nicole', 'Isabel', 'Rosa Elena', 'Yaritza',
                  'Carolina', 'Melissa', 'Stephanie', 'Laura', 'Patricia'),
              ELT(1 + MOD(i * 5, 12), 'Juan Pablo', 'Luis Alberto', 'Ramón', 'Pedro', 'Jorge', 'Manuel', 'Ricardo',
                  'Eduardo', 'Alexander', 'Héctor', 'Félix', 'Wilson')),
           CONCAT(ELT(1 + MOD(i * 3, 20), 'Pérez', 'García', 'Martínez', 'Rodríguez', 'Santana', 'Reyes', 'Jiménez',
                      'Castillo', 'Vásquez', 'Peña', 'Mejía', 'Rosario', 'Báez', 'Núñez', 'Guerrero', 'De la Cruz',
                      'Almonte', 'Ureña', 'Espinal', 'Batista'),
                  ' ',
                  ELT(1 + MOD(i * 11 + 5, 20), 'Pérez', 'García', 'Martínez', 'Rodríguez', 'Santana', 'Reyes', 'Jiménez',
                      'Castillo', 'Vásquez', 'Peña', 'Mejía', 'Rosario', 'Báez', 'Núñez', 'Guerrero', 'De la Cruz',
                      'Almonte', 'Ureña', 'Espinal', 'Batista')),
           DATE_SUB('2007-06-15', INTERVAL MOD(i * 37, 1400) DAY),
           IF(MOD(i, 2) = 0, 'F', 'M'),
           CONCAT('e', IF(MOD(i, 3) = 0, '2025', '2026'), LPAD(100 + i, 4, '0'), '@est.uvd.example'),
           CONCAT('849-555-', LPAD(2000 + i, 4, '0')),
           ELT(1 + MOD(i, 6), 'Santo Domingo Este', 'Distrito Nacional', 'Santo Domingo Oeste', 'Santiago de los Caballeros',
               'La Romana', 'Puerto Plata'),
           1 + MOD(i, 4),
           CASE MOD(i, 6) WHEN 3 THEN 2 WHEN 4 THEN 3 WHEN 5 THEN 4 ELSE 1 END,
           CASE MOD(i, 6) WHEN 3 THEN 'Recinto Santiago' WHEN 4 THEN 'Recinto La Romana' WHEN 5 THEN 'Recinto Puerto Plata'
                ELSE 'Recinto Santo Domingo (Sede Central)' END,
           CASE MOD(i, 3) WHEN 0 THEN 1 WHEN 1 THEN 2 ELSE 3 END
    FROM n;

    -- -------------------------------------------------------------- horarios y docente de cada materia
    -- Franjas: A LU-MI 8-10 · B LU-MI 10-12 · C MA-JU 8-10 · D MA-JU 10-12 · E VI 8-12 (sin choques dentro de cada cuatrimestre)
    DROP TEMPORARY TABLE IF EXISTS tmp_franjas;
    CREATE TEMPORARY TABLE tmp_franjas (franja CHAR(1) PRIMARY KEY, dias VARCHAR(10), hora_inicio TIME, hora_fin TIME);
    INSERT INTO tmp_franjas VALUES
    ('A', 'LU,MI', '08:00', '10:00'), ('B', 'LU,MI', '10:00', '12:00'), ('C', 'MA,JU', '08:00', '10:00'),
    ('D', 'MA,JU', '10:00', '12:00'), ('E', 'VI', '08:00', '12:00');

    DROP TEMPORARY TABLE IF EXISTS tmp_materias;
    CREATE TEMPORARY TABLE tmp_materias (materia_id BIGINT PRIMARY KEY, franja CHAR(1), docente_id BIGINT);
    INSERT INTO tmp_materias VALUES
    (1,'A',1),(2,'B',8),(3,'C',4),(4,'D',8),(5,'B',9),(6,'C',1),(7,'A',4),(8,'A',7),(9,'E',2),(10,'D',2),
    (11,'D',3),(12,'C',3),(13,'A',3),(14,'B',3),(15,'E',5),(16,'C',5),(17,'B',5),(18,'D',5),(19,'E',6),(20,'C',6),
    (21,'A',6),(22,'B',7),(23,'E',10),(24,'A',10),(25,'C',7),(26,'D',9),(27,'A',2),(28,'B',2),(29,'A',5),(30,'B',6),(31,'B',10);

    -- Aulas del Recinto Santo Domingo (ids de sige_campus)
    DROP TEMPORARY TABLE IF EXISTS tmp_aulas;
    CREATE TEMPORARY TABLE tmp_aulas (n INT PRIMARY KEY, aula_id BIGINT, nombre VARCHAR(60));
    INSERT INTO tmp_aulas VALUES
    (1, 1, 'A-101 · Edificio A'), (2, 2, 'A-102 · Edificio A'), (3, 3, 'A-103 · Edificio A'), (4, 4, 'A-104 · Edificio A'),
    (5, 5, 'A-201 · Edificio A'), (6, 6, 'A-202 · Edificio A'), (7, 7, 'B-101 · Edificio B'), (8, 8, 'B-102 · Edificio B'),
    (9, 9, 'B-201 · Edificio B'), (10, 10, 'B-301 · Edificio B');

    -- -------------------------------------------------------------- secciones de los períodos 1-4 (las que necesita cada cohorte)
    INSERT INTO secciones (materia_id, periodo_id, docente_id, numero, modalidad, recinto_id, recinto_nombre, aula_id, aula_nombre,
                           dias, hora_inicio, hora_fin, cupo, estado)
    SELECT x.materia_id, x.periodo_id, x.docente_id, '01', 'PRESENCIAL', 1, 'Recinto Santo Domingo (Sede Central)',
           a.aula_id, a.nombre, x.dias, x.hora_inicio, x.hora_fin, 35, IF(x.periodo_id < 4, 'CERRADA', 'ABIERTA')
    FROM (
        SELECT d.materia_id, d.periodo_id, tm.docente_id, f.dias, f.hora_inicio, f.hora_fin,
               ROW_NUMBER() OVER (PARTITION BY d.periodo_id, tm.franja ORDER BY d.materia_id) AS rn
        FROM (SELECT DISTINCT pe.materia_id, p.id AS periodo_id
              FROM estudiantes e
              JOIN periodos p ON p.id BETWEEN e.periodo_ingreso_id AND 4
              JOIN pensum pe ON pe.carrera_id = e.carrera_id AND pe.periodo_sugerido = p.id - e.periodo_ingreso_id + 1) d
        JOIN tmp_materias tm ON tm.materia_id = d.materia_id
        JOIN tmp_franjas f ON f.franja = tm.franja
    ) x
    JOIN tmp_aulas a ON a.n = x.rn;

    -- -------------------------------------------------------------- oferta del período 5 (inscripción abierta): todas las materias
    INSERT INTO secciones (materia_id, periodo_id, docente_id, numero, modalidad, recinto_id, recinto_nombre, aula_id, aula_nombre,
                           dias, hora_inicio, hora_fin, cupo, estado)
    SELECT x.materia_id, 5, x.docente_id, '01', 'PRESENCIAL', 1, 'Recinto Santo Domingo (Sede Central)',
           a.aula_id, a.nombre, x.dias, x.hora_inicio, x.hora_fin, 30, 'ABIERTA'
    FROM (
        SELECT tm.materia_id, tm.docente_id, f.dias, f.hora_inicio, f.hora_fin,
               ROW_NUMBER() OVER (PARTITION BY tm.franja ORDER BY tm.materia_id) AS rn
        FROM tmp_materias tm JOIN tmp_franjas f ON f.franja = tm.franja
    ) x
    JOIN tmp_aulas a ON a.n = x.rn;

    -- Secciones adicionales en Santiago (tarde) y una virtual los sábados
    INSERT INTO secciones (materia_id, periodo_id, docente_id, numero, modalidad, recinto_id, recinto_nombre, aula_id, aula_nombre,
                           dias, hora_inicio, hora_fin, cupo, estado) VALUES
    (1, 5, 1, '02', 'PRESENCIAL', 2, 'Recinto Santiago', 12, 'P-101 · Edificio Principal', 'LU,MI', '14:00', '16:00', 25, 'ABIERTA'),
    (2, 5, 8, '02', 'PRESENCIAL', 2, 'Recinto Santiago', 12, 'P-101 · Edificio Principal', 'MA,JU', '14:00', '16:00', 25, 'ABIERTA'),
    (3, 5, 4, '02', 'PRESENCIAL', 2, 'Recinto Santiago', 13, 'P-102 · Edificio Principal', 'LU,MI', '16:00', '18:00', 25, 'ABIERTA'),
    (7, 5, 4, '02', 'HIBRIDA',    2, 'Recinto Santiago', 13, 'P-102 · Edificio Principal', 'MA,JU', '16:00', '18:00', 25, 'ABIERTA'),
    (26, 5, 9, '02', 'VIRTUAL',   NULL, NULL, NULL, NULL, 'SA', '08:00', '10:00', 40, 'ABIERTA');

    -- -------------------------------------------------------------- inscripciones de los períodos 1-4
    INSERT INTO inscripciones (estudiante_id, seccion_id, fecha_inscripcion)
    SELECT e.id, s.id, TIMESTAMP(DATE_ADD(p.inicio_inscripcion, INTERVAL MOD(e.id, 15) DAY), '10:00:00')
    FROM estudiantes e
    JOIN periodos p ON p.id BETWEEN e.periodo_ingreso_id AND 4
    JOIN pensum pe ON pe.carrera_id = e.carrera_id AND pe.periodo_sugerido = p.id - e.periodo_ingreso_id + 1
    JOIN secciones s ON s.materia_id = pe.materia_id AND s.periodo_id = p.id AND s.numero = '01';

    -- Carlos (2) reprobó Metodología en 2026-1 y la repitió en 2026-2
    INSERT INTO inscripciones (estudiante_id, seccion_id, fecha_inscripcion)
    SELECT 2, s.id, '2026-04-20 09:30:00' FROM secciones s WHERE s.materia_id = 5 AND s.periodo_id = 3 AND s.numero = '01';

    -- -------------------------------------------------------------- calificaciones
    -- Períodos cerrados: notas completas y publicadas (algunas materias sin dependientes quedan reprobadas)
    INSERT INTO calificaciones (inscripcion_id, primer_parcial, segundo_parcial, practicas, examen_final, nota_final, literal, publicada)
    SELECT q.id, ROUND(q.nota * 0.25), ROUND(q.nota * 0.25), ROUND(q.nota * 0.20),
           q.nota - 2 * ROUND(q.nota * 0.25) - ROUND(q.nota * 0.20), q.nota, fn_literal(q.nota), 1
    FROM (
        SELECT i.id,
               CASE WHEN s.materia_id IN (2, 4, 5, 7) AND MOD(i.estudiante_id * 13 + s.materia_id, 9) = 0
                    THEN 52 + MOD(i.estudiante_id, 15)
                    ELSE 70 + MOD(i.estudiante_id * 17 + s.materia_id * 11 + s.periodo_id * 7, 30) END AS nota
        FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
        WHERE s.periodo_id < 4
    ) q;

    -- Ajuste del caso de Carlos: 58 (F) en 2026-1 y 78 (C) al repetirla
    UPDATE calificaciones c JOIN inscripciones i ON i.id = c.inscripcion_id JOIN secciones s ON s.id = i.seccion_id
    SET c.primer_parcial = 15, c.segundo_parcial = 14, c.practicas = 12, c.examen_final = 17, c.nota_final = 58, c.literal = 'F'
    WHERE i.estudiante_id = 2 AND s.materia_id = 5 AND s.periodo_id = 2;
    UPDATE calificaciones c JOIN inscripciones i ON i.id = c.inscripcion_id JOIN secciones s ON s.id = i.seccion_id
    SET c.primer_parcial = 20, c.segundo_parcial = 19, c.practicas = 16, c.examen_final = 23, c.nota_final = 78, c.literal = 'C'
    WHERE i.estudiante_id = 2 AND s.materia_id = 5 AND s.periodo_id = 3;

    -- Período en curso: primer y segundo parcial publicados; prácticas y examen final pendientes
    INSERT INTO calificaciones (inscripcion_id, primer_parcial, segundo_parcial, publicada)
    SELECT i.id,
           ROUND((70 + MOD(i.estudiante_id * 17 + s.materia_id * 11, 30)) * 0.25),
           ROUND((68 + MOD(i.estudiante_id * 7 + s.materia_id * 5, 32)) * 0.25),
           1
    FROM inscripciones i JOIN secciones s ON s.id = i.seccion_id
    WHERE s.periodo_id = 4;

    -- Rafael (12) retiró Desarrollo de Aplicaciones Web en el período en curso
    DELETE c FROM calificaciones c JOIN inscripciones i ON i.id = c.inscripcion_id JOIN secciones s ON s.id = i.seccion_id
    WHERE i.estudiante_id = 12 AND s.materia_id = 14 AND s.periodo_id = 4;
    UPDATE inscripciones i JOIN secciones s ON s.id = i.seccion_id
    SET i.estado = 'RETIRADA', i.fecha_retiro = '2026-10-20 11:15:00'
    WHERE i.estudiante_id = 12 AND s.materia_id = 14 AND s.periodo_id = 4;

    DROP TEMPORARY TABLE IF EXISTS tmp_franjas;
    DROP TEMPORARY TABLE IF EXISTS tmp_materias;
    DROP TEMPORARY TABLE IF EXISTS tmp_aulas;
    END IF;
END $$

DELIMITER ;

CALL sp_demo_cargar();
