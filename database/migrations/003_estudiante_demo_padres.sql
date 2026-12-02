-- ============================================================
-- MIGRACIÓN 003 · Estudiante de PRUEBA para el control parental
-- Solo para desarrollo/demostración. No la ejecutes en producción.
--
-- Requisitos (en este orden):
--   1) Base kmap creada con database/kmap_clean.sql
--   2) Migración database/migrations/002_codigo_parental.sql ya ejecutada
--
-- Uso:
--   mysql -u root -p < database/migrations/003_estudiante_demo_padres.sql
--   (o en phpMyAdmin: base kmap > Importar)
--
-- Es idempotente: puedes ejecutarla varias veces; deja siempre los mismos datos.
--
-- DATOS DE PRUEBA
--   Estudiante .... Mateo Demo Padres
--   Código SIS .... 202399999
--   Correo ........ padres.demo@est.umss.edu
--   Contraseña .... 123456   (también sirve el propio SIS)
--   Código padres . PAD-DEMO-7K4M
-- ============================================================

USE kmap;

-- 1) Estudiante (si ya existe, no se duplica)
INSERT IGNORE INTO usuarios
    (rol, nombre, apellido, email, codigo_sis, password_hash, telefono, activo)
VALUES
    ('estudiante', 'Mateo', 'Demo Padres', 'padres.demo@est.umss.edu', '202399999',
     '$2b$12$demoEstudianteHashKey0099', NULL, 1);

-- 2) Código para padres fijo y legible (para poder probar fácilmente)
UPDATE usuarios
   SET codigo_parental = 'PAD-DEMO-7K4M', activo = 1
 WHERE codigo_sis = '202399999';

SET @demo := (SELECT id FROM usuarios WHERE codigo_sis = '202399999' LIMIT 1);

-- 3) Inscrito en las 3 materias
INSERT IGNORE INTO inscripciones (materia_id, estudiante_id, estado) VALUES
    (1, @demo, 'activo'),
    (2, @demo, 'activo'),
    (3, @demo, 'activo');

-- 4) Notas de ejemplo (se reemplazan en cada ejecución).
--    El mapa de calor usa la MEJOR nota por tema:
--      >= 71 cian (dominado) · 51-70 ámbar (en progreso) · < 51 rojo (reforzar) · sin intento = violeta
DELETE FROM intentos_quiz WHERE estudiante_id = @demo;

INSERT INTO intentos_quiz (estudiante_id, tema_id, puntaje, aprobado, duracion_ms, fecha) VALUES
    -- Bases de Datos (temas 1-6)
    (@demo,  1, 70.00, 1, 61000, NOW() - INTERVAL 12 DAY),
    (@demo,  1, 92.00, 1, 47000, NOW() - INTERVAL 9 DAY),   -- mejor nota: 92 (dominado)
    (@demo,  2, 78.00, 1, 55000, NOW() - INTERVAL 8 DAY),   -- dominado
    (@demo,  3, 65.00, 1, 58000, NOW() - INTERVAL 7 DAY),   -- en progreso
    (@demo,  4, 30.00, 0, 70000, NOW() - INTERVAL 6 DAY),
    (@demo,  4, 38.00, 0, 66000, NOW() - INTERVAL 3 DAY),   -- mejor nota: 38 (reforzar)
    (@demo,  5, 55.00, 1, 63000, NOW() - INTERVAL 2 DAY),   -- en progreso
    -- tema 6 sin intentos: "sin evaluar"

    -- Programación I (temas 7-11)
    (@demo,  7, 88.00, 1, 42000, NOW() - INTERVAL 11 DAY),  -- dominado
    (@demo,  8, 72.00, 1, 50000, NOW() - INTERVAL 5 DAY),   -- dominado
    (@demo,  9, 45.00, 0, 68000, NOW() - INTERVAL 1 DAY),   -- reforzar
    -- temas 10 y 11 sin intentos

    -- Álgebra Lineal (temas 12-14)
    (@demo, 12, 60.00, 1, 57000, NOW() - INTERVAL 10 DAY),  -- en progreso
    (@demo, 13, 30.00, 0, 72000, NOW() - INTERVAL 4 DAY);  -- reforzar
    -- tema 14 sin intentos

-- 5) Verificación rápida (debe mostrar 1 fila con el código, 3 materias y 12 intentos)
SELECT u.id, u.nombre, u.codigo_sis, u.codigo_parental,
       (SELECT COUNT(*) FROM inscripciones i WHERE i.estudiante_id = u.id) AS materias,
       (SELECT COUNT(*) FROM intentos_quiz q WHERE q.estudiante_id = u.id) AS intentos
  FROM usuarios u
 WHERE u.codigo_sis = '202399999';
