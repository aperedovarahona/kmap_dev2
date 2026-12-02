<?php
defined('BASEPATH') OR exit('No direct script access allowed');

/**
 * Registro y límite de intentos del apartado Padres.
 * Bloquea por IP y por código SIS tras varios intentos fallidos seguidos,
 * para que no se pueda adivinar un código parental probando combinaciones.
 */
class Acceso_padres_model extends CI_Model {

    const WINDOW_SECONDS = 600; // ventana de 10 minutos
    const MAX_FAILS_IP   = 5;   // fallos permitidos por IP dentro de la ventana
    const MAX_FAILS_SIS  = 15;  // fallos permitidos por SIS (frena ataques desde varias IP)

    public function __construct() {
        parent::__construct();
        $this->load->database();
    }

    /** Segundos que faltan para poder reintentar. 0 = no está bloqueado. */
    public function seconds_locked($ip, $sis) {
        $by_ip  = $this->lock_for('ip', $ip, self::MAX_FAILS_IP);
        $by_sis = $sis !== '' ? $this->lock_for('codigo_sis', $sis, self::MAX_FAILS_SIS) : 0;
        return max($by_ip, $by_sis);
    }

    protected function lock_for($column, $value, $max) {
        // $column es siempre una constante interna escrita arriba, nunca un dato del usuario
        $sql = "SELECT COUNT(*) AS n, TIMESTAMPDIFF(SECOND, MIN(fecha), NOW()) AS edad
                FROM accesos_padres
                WHERE exito = 0 AND {$column} = ?
                  AND fecha >= (NOW() - INTERVAL " . (int) self::WINDOW_SECONDS . " SECOND)";
        $row = $this->db->query($sql, [$value])->row_array();

        if (!$row || (int) $row['n'] < $max) {
            return 0;
        }
        // El bloqueo termina cuando el fallo más antiguo sale de la ventana
        return max(1, self::WINDOW_SECONDS - (int) $row['edad']);
    }

    /**
     * Registra un intento. No guarda el código escrito, solo IP, SIS y resultado.
     * Devuelve false si no se pudo guardar (p. ej. falta ejecutar la migración 002).
     */
    public function log($ip, $sis, $ok) {
        $saved = $this->db->insert('accesos_padres', [
            'ip'         => substr((string) $ip, 0, 45),
            'codigo_sis' => substr((string) $sis, 0, 50),
            'exito'      => $ok ? 1 : 0
        ]);

        // Limpieza ocasional de registros viejos
        if ($saved && random_int(1, 20) === 1) {
            $this->db->query('DELETE FROM accesos_padres WHERE fecha < (NOW() - INTERVAL 2 DAY)');
        }
        return (bool) $saved;
    }
}
