-- =====================================================================
-- servicio-campus · DATOS DE EJEMPLO (solo si no hay recintos)
-- Recintos ficticios con coordenadas aproximadas en cada ciudad. Ids alineados con sige_academico.
-- =====================================================================

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_demo_cargar $$
CREATE PROCEDURE sp_demo_cargar()
BEGIN
    IF NOT EXISTS (SELECT 1 FROM recintos) THEN
    INSERT INTO recintos (id, codigo, nombre, direccion, ciudad, provincia, telefono, email, horario, descripcion,
                          latitud, longitud, es_principal) VALUES
    (1, 'SD', 'Recinto Santo Domingo (Sede Central)', 'Av. 27 de Febrero #350, Ensanche Naco', 'Santo Domingo', 'Distrito Nacional',
        '809-555-0100', 'sede@uvd.example', 'Lunes a viernes 7:00 a. m. – 10:00 p. m. · Sábados 8:00 a. m. – 5:00 p. m.',
        'Sede principal: Rectoría, Registro central, Biblioteca central y todas las facultades.', 18.4722000, -69.9308000, 1),
    (2, 'STI', 'Recinto Santiago', 'Av. Estrella Sadhalá #120', 'Santiago de los Caballeros', 'Santiago',
        '809-555-0200', 'santiago@uvd.example', 'Lunes a viernes 7:30 a. m. – 9:30 p. m. · Sábados 8:00 a. m. – 1:00 p. m.',
        'Ofrece Administración, Psicología e Ingeniería de Software. Cuenta con Cámara Gesell.', 19.4530000, -70.6890000, 0),
    (3, 'LRO', 'Recinto La Romana', 'Av. Libertad #45', 'La Romana', 'La Romana',
        '809-555-0300', 'laromana@uvd.example', 'Lunes a viernes 8:00 a. m. – 9:00 p. m.',
        'Recinto regional del Este con laboratorio de computación.', 18.4300000, -68.9700000, 0),
    (4, 'PPL', 'Recinto Puerto Plata', 'Av. Luis Ginebra #78', 'San Felipe de Puerto Plata', 'Puerto Plata',
        '809-555-0400', 'puertoplata@uvd.example', 'Lunes a viernes 8:00 a. m. – 9:00 p. m.',
        'Recinto regional del Norte.', 19.7900000, -70.6850000, 0),
    (5, 'SFM', 'Recinto San Francisco de Macorís', 'Av. Libertad #210', 'San Francisco de Macorís', 'Duarte',
        '809-555-0500', 'sfm@uvd.example', 'Lunes a viernes 8:00 a. m. – 9:00 p. m.',
        'Recinto regional del Nordeste (apertura 2026).', 19.2990000, -70.2530000, 0);

    INSERT INTO edificios (id, recinto_id, codigo, nombre, descripcion, pisos, latitud, longitud) VALUES
    (1, 1, 'A', 'Edificio A', 'Aulas generales y decanatos', 3, 18.4723500, -69.9310500),
    (2, 1, 'B', 'Edificio B', 'Laboratorios y Auditorio Central', 3, 18.4719500, -69.9305000),
    (3, 1, 'C', 'Edificio C', 'Biblioteca, Registro, Caja y Bienestar Estudiantil', 2, 18.4725500, -69.9303000),
    (4, 2, 'P', 'Edificio Principal', 'Aulas, Registro y Caja', 3, 19.4531000, -70.6892000),
    (5, 2, 'L', 'Edificio de Laboratorios', 'Laboratorio de computación y Cámara Gesell', 2, 19.4528500, -70.6887000),
    (6, 3, 'R', 'Edificio Central', 'Aulas, laboratorio y servicios', 2, 18.4301000, -68.9701000),
    (7, 4, 'PP', 'Edificio Central', 'Aulas, laboratorio y servicios', 2, 19.7900500, -70.6851000),
    (8, 5, 'SF', 'Edificio Central', 'Aulas y servicios', 2, 19.2991000, -70.2531000);

    INSERT INTO aulas (id, edificio_id, codigo, nombre, tipo, capacidad, piso, recursos) VALUES
    (1, 1, 'A-101', 'Aula 101', 'AULA', 40, 1, 'Proyector, aire acondicionado, pizarra blanca'),
    (2, 1, 'A-102', 'Aula 102', 'AULA', 40, 1, 'Proyector, aire acondicionado, pizarra blanca'),
    (3, 1, 'A-103', 'Aula 103', 'AULA', 35, 1, 'Proyector, aire acondicionado'),
    (4, 1, 'A-104', 'Aula 104', 'AULA', 35, 1, 'Proyector, aire acondicionado'),
    (5, 1, 'A-201', 'Aula 201', 'AULA', 40, 2, 'Pantalla interactiva, aire acondicionado'),
    (6, 1, 'A-202', 'Aula 202', 'AULA', 40, 2, 'Pantalla interactiva, aire acondicionado'),
    (7, 2, 'B-101', 'Laboratorio de Computación 1', 'LABORATORIO', 30, 1, '30 computadoras, proyector, software de desarrollo'),
    (8, 2, 'B-102', 'Laboratorio de Computación 2', 'LABORATORIO', 30, 1, '30 computadoras, proyector, servidores de práctica'),
    (9, 2, 'B-201', 'Laboratorio de Ciencias', 'LABORATORIO', 30, 2, 'Equipos de física y química, campana de extracción'),
    (10, 2, 'B-301', 'Auditorio Central', 'AUDITORIO', 150, 3, 'Sonido profesional, proyector, transmisión en vivo'),
    (11, 3, 'C-101', 'Sala de Estudio Grupal', 'SALA', 20, 1, 'Mesas colaborativas, pantalla, wifi'),
    (12, 4, 'P-101', 'Aula 101', 'AULA', 35, 1, 'Proyector, aire acondicionado'),
    (13, 4, 'P-102', 'Aula 102', 'AULA', 35, 1, 'Proyector, aire acondicionado'),
    (14, 4, 'P-201', 'Aula 201', 'AULA', 35, 2, 'Proyector, aire acondicionado'),
    (15, 4, 'P-202', 'Aula 202', 'AULA', 35, 2, 'Proyector, aire acondicionado'),
    (16, 5, 'L-101', 'Laboratorio de Computación', 'LABORATORIO', 25, 1, '25 computadoras, proyector'),
    (17, 5, 'L-102', 'Cámara Gesell', 'LABORATORIO', 15, 1, 'Sala de observación con espejo unidireccional y grabación'),
    (18, 6, 'R-101', 'Aula 101', 'AULA', 30, 1, 'Proyector, aire acondicionado'),
    (19, 6, 'R-102', 'Aula 102', 'AULA', 30, 1, 'Proyector, aire acondicionado'),
    (20, 6, 'R-103', 'Laboratorio de Computación', 'LABORATORIO', 25, 2, '25 computadoras'),
    (21, 7, 'PP-101', 'Aula 101', 'AULA', 30, 1, 'Proyector, aire acondicionado'),
    (22, 7, 'PP-102', 'Aula 102', 'AULA', 30, 1, 'Proyector, aire acondicionado'),
    (23, 7, 'PP-103', 'Laboratorio de Computación', 'LABORATORIO', 20, 2, '20 computadoras'),
    (24, 8, 'SF-101', 'Aula 101', 'AULA', 30, 1, 'Proyector, aire acondicionado'),
    (25, 8, 'SF-102', 'Aula 102', 'AULA', 30, 1, 'Proyector, aire acondicionado');
    END IF;
END $$

DELIMITER ;

CALL sp_demo_cargar();
