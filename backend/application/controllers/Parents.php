<?php
defined('BASEPATH') OR exit('No direct script access allowed');

/**
 * Apartado Padres (control parental)
 *
 * POST /api/parents/access   { "sis": "202012345", "code": "PAD-XXXX-XXXX" }
 *
 * Si el SIS y el código coinciden, devuelve SOLO los datos de ese estudiante
 * (materias, grafo e intentos) para dibujar el mapa de calor. Es de solo lectura.
 * Aplica límite de intentos fallidos por IP y por SIS (ver Acceso_padres_model).
 */
class Parents extends CI_Controller {

    public function __construct() {
        parent::__construct();
        $this->load->model('Usuario_model');
        $this->load->model('Kmap_model');
        $this->load->model('Acceso_padres_model');
    }

    public function access() {
        if ($this->input->method() !== 'post') {
            return $this->reply(405, ['ok' => false, 'code' => 'METHOD_NOT_ALLOWED', 'message' => 'Usa el método POST.']);
        }
        if (!$this->db->is_connected()) {
            return $this->reply(503, ['ok' => false, 'code' => 'DB_DOWN', 'message' => 'La base de datos no está disponible.']);
        }

        $input = $this->input->post_or_json();
        $sis = substr(trim((string) ($input['sis'] ?? ($input['sisCode'] ?? ''))), 0, 50);
        $code = $this->Usuario_model->normalize_parent_code($input['code'] ?? '');
        $ip = $this->client_ip();

        // 1) ¿Demasiados intentos fallidos?
        $locked = $this->Acceso_padres_model->seconds_locked($ip, $sis);
        if ($locked > 0) {
            return $this->reply(429, [
                'ok' => false,
                'code' => 'RATE_LIMITED',
                'retryAfter' => $locked,
                'message' => 'Demasiados intentos fallidos. Vuelve a intentarlo en ' . ceil($locked / 60) . ' minuto(s).'
            ]);
        }

        // 2) Verificar SIS + código. El mismo mensaje sirve para "SIS inexistente" y "código incorrecto"
        $student = $this->Usuario_model->find_student_by_parent_access($sis, $code);

        // Si no se puede registrar el intento, el límite de fallos no funcionaría: no se da acceso (fail-closed)
        if (!$this->Acceso_padres_model->log($ip, $sis, (bool) $student)) {
            $detail = (defined('ENVIRONMENT') && ENVIRONMENT === 'development') ? $this->db->get_error() : null;
            return $this->reply(500, [
                'ok' => false,
                'code' => 'SETUP_INCOMPLETE',
                'message' => 'El servidor no está configurado del todo. Falta ejecutar database/migrations/002_codigo_parental.sql.',
                'detail' => $detail
            ]);
        }

        if (!$student) {
            return $this->reply(401, [
                'ok' => false,
                'code' => 'INVALID',
                'message' => 'El número de estudiante o el código no son correctos. Revísalos e inténtalo de nuevo.'
            ]);
        }

        // 3) Solo los datos de ese estudiante
        return $this->reply(200, [
            'ok' => true,
            'student' => [
                'id' => (string) $student['id'],
                'name' => trim($student['nombre'] . ' ' . $student['apellido']),
                'sis' => $student['codigo_sis']
            ],
            'data' => $this->Kmap_model->get_student_snapshot($student['id'])
        ]);
    }

    protected function reply($status, $payload) {
        return $this->output
            ->set_status_header($status)
            ->set_content_type('application/json')
            ->set_output(json_encode($payload, JSON_UNESCAPED_UNICODE));
    }

    /**
     * IP del cliente. Si la petición llega por un proxy local/privado (Vite en desarrollo,
     * nginx en producción) se usa la última IP de X-Forwarded-For, la que añadió ese proxy.
     * Si llega directo desde internet, X-Forwarded-For se ignora (el cliente podría falsearlo).
     */
    protected function client_ip() {
        $remote = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
        $is_public = filter_var($remote, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false;

        if (!$is_public && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            $chain = array_map('trim', explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']));
            $last = end($chain);
            if (filter_var($last, FILTER_VALIDATE_IP)) {
                return $last;
            }
        }
        return $remote;
    }
}
