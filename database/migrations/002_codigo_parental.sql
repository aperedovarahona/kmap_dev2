-- ============================================================
-- MIGRACIÓN 002 · Control parental
-- Para bases de datos `kmap` YA CREADAS (no borra datos).
-- Es idempotente: puedes ejecutarla más de una vez.
--
--   mysql -u root -p < database/migrations/002_codigo_parental.sql
--
-- Las bases nuevas (database/kmap_clean.sql) ya incluyen estos cambios.
-- Los estudiantes existentes reciben su código automáticamente la
-- primera vez que inician sesión o abren su perfil (el backend lo genera).
-- ============================================================

USE kmap;

-- 1) Columna codigo_parental en usuarios (solo si todavía no existe)
SET @existe := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'usuarios'
      AND COLUMN_NAME = 'codigo_parental'
);
SET @sql := IF(
    @existe = 0,
    'ALTER TABLE usuarios
        ADD COLUMN codigo_parental VARCHAR(20) NULL AFTER codigo_sis,
        ADD UNIQUE KEY uq_usuarios_codigo_parental (codigo_parental)',
    'SELECT ''La columna codigo_parental ya existe, no se hace nada'' AS aviso'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2) Registro de accesos del apartado Padres (límite de intentos fallidos)
CREATE TABLE IF NOT EXISTS accesos_padres (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ip VARCHAR(45) NOT NULL,
    codigo_sis VARCHAR(50) NOT NULL,
    exito TINYINT(1) NOT NULL DEFAULT 0,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_acc_ip_fecha (ip, fecha),
    KEY idx_acc_sis_fecha (codigo_sis, fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
