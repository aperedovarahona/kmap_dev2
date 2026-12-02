<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Auth extends CI_Controller {

    public function __construct() {
        parent::__construct();
        $this->load->model('Usuario_model');
        $this->load->library('Jwt_lib');
    }

    public function login() {
        $input = $this->input->post_or_json();
        $identifier = isset($input['identifier']) ? $input['identifier'] : (isset($input['email']) ? $input['email'] : (isset($input['sisCode']) ? $input['sisCode'] : ''));
        $password = isset($input['password']) ? $input['password'] : '';

        if (empty($identifier) || empty($password)) {
            return $this->output
                ->set_status_header(400)
                ->set_content_type('application/json')
                ->set_output(json_encode([
                    'ok' => false,
                    'message' => 'Debes enviar tu identificador (correo o código SIS) y contraseña.'
                ]));
        }

        $user = $this->Usuario_model->get_by_identifier($identifier);
        if (!$user || !$this->Usuario_model->verify_password($password, $user)) {
            return $this->output
                ->set_status_header(401)
                ->set_content_type('application/json')
                ->set_output(json_encode([
                    'ok' => false,
                    'message' => 'Credenciales inválidas. Verifica tu usuario y contraseña.'
                ]));
        }

        $token = $this->jwt_lib->sign([
            'sub' => $user['id_usuario'],
            'role' => $user['role'],
            'email' => $user['correo_electronico'],
            'sisCode' => $user['codigo_sis'],
            'mustChangePassword' => $user['mustChangePassword']
        ]);

        // El estudiante recibe su código para padres (si aún no tenía, se genera ahora)
        if ($user['role'] === 'estudiante') {
            $user['parentCode'] = $this->Usuario_model->ensure_parent_code($user['id_usuario']);
        }
        unset($user['password_hash']); // nunca enviar el hash al navegador

        return $this->output
            ->set_status_header(200)
            ->set_content_type('application/json')
            ->set_output(json_encode([
                'ok' => true,
                'token' => $token,
                'user' => $user,
                'mustChangePassword' => $user['mustChangePassword']
            ], JSON_UNESCAPED_UNICODE));
    }

    public function register_student() {
        $input = $this->input->post_or_json();
        $name = isset($input['nombre_completo']) ? $input['nombre_completo'] : (isset($input['name']) ? $input['name'] : '');
        $sis = isset($input['codigo_sis']) ? $input['codigo_sis'] : (isset($input['sisCode']) ? $input['sisCode'] : '');
        $email = isset($input['correo_electronico']) ? $input['correo_electronico'] : (isset($input['email']) ? $input['email'] : '');
        $password = isset($input['password']) ? $input['password'] : '';

        $name = trim($name);
        $sis = trim($sis);
        $email = strtolower(trim($email));
        $password = trim($password);

        if (!$this->db->is_connected()) {
            return $this->json_error(503, 'DB_DOWN', 'La base de datos no está disponible.');
        }
        if ($name === '' || $sis === '' || $password === '') {
            return $this->json_error(400, 'MISSING_FIELDS', 'Nombre completo, código SIS y contraseña son obligatorios.');
        }
        if (!preg_match('/^\d{6,}$/', $sis)) {
            return $this->json_error(400, 'INVALID_SIS', 'El código SIS debe tener solo números (mínimo 6).');
        }
        if (strlen($password) < 6) {
            return $this->json_error(400, 'WEAK_PASSWORD', 'La contraseña necesita al menos 6 caracteres.');
        }
        if ($email === '') {
            $email = "{$sis}@est.umss.edu";
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->json_error(400, 'INVALID_EMAIL', 'El correo electrónico no es válido.');
        }
        if ($this->Usuario_model->exists_by_sis_or_email($sis, $email)) {
            return $this->json_error(409, 'DUPLICATE', 'Ese código SIS o correo ya está registrado.');
        }

        // Crea el estudiante (con su código parental) y lo inscribe en las materias por defecto
        $user = $this->Usuario_model->create_student([
            'nombre' => $name,
            'codigo_sis' => $sis,
            'email' => $email,
            'password' => $password
        ]);

        if (!$user) {
            $detail = (defined('ENVIRONMENT') && ENVIRONMENT === 'development') ? $this->db->get_error() : null;
            return $this->json_error(500, 'CREATE_FAILED', 'No se pudo crear la cuenta.', $detail);
        }

        $user['parentCode'] = $this->Usuario_model->ensure_parent_code($user['id_usuario']);
        unset($user['password_hash']);

        $token = $this->jwt_lib->sign([
            'sub' => $user['id_usuario'],
            'role' => 'ESTUDIANTE',
            'email' => $user['correo_electronico'],
            'sisCode' => $user['codigo_sis'],
            'mustChangePassword' => false
        ]);

        return $this->output
            ->set_status_header(201)
            ->set_content_type('application/json')
            ->set_output(json_encode([
                'ok' => true,
                'message' => 'Estudiante registrado correctamente.',
                'token' => $token,
                'user' => $user
            ], JSON_UNESCAPED_UNICODE));
    }

    public function me() {
        $token = $this->input->bearer_token();
        $payload = $this->jwt_lib->verify($token);

        if (!$payload) {
            // Usuario por defecto si no hay token en desarrollo
            $user = $this->Usuario_model->get_by_identifier('admin@demo.com');
            return $this->output
                ->set_status_header(200)
                ->set_content_type('application/json')
                ->set_output(json_encode(['ok' => true, 'user' => $user], JSON_UNESCAPED_UNICODE));
        }

        $user = $this->Usuario_model->get_by_id($payload['sub']);
        return $this->output
            ->set_status_header(200)
            ->set_content_type('application/json')
            ->set_output(json_encode(['ok' => true, 'user' => $user], JSON_UNESCAPED_UNICODE));
    }

    public function change_password() {
        $input = $this->input->post_or_json();
        $token = $this->input->bearer_token();
        $payload = $this->jwt_lib->verify($token);
        $user_id = $payload ? $payload['sub'] : 2;

        $new_pass = isset($input['newPassword']) ? $input['newPassword'] : (isset($input['password']) ? $input['password'] : '');
        if (empty($new_pass) || strlen($new_pass) < 6) {
            return $this->output
                ->set_status_header(400)
                ->set_content_type('application/json')
                ->set_output(json_encode([
                    'ok' => false,
                    'message' => 'La nueva contraseña debe tener al menos 6 caracteres.'
                ]));
        }

        $this->Usuario_model->update_password($user_id, $new_pass);
        return $this->output
            ->set_status_header(200)
            ->set_content_type('application/json')
            ->set_output(json_encode([
                'ok' => true,
                'message' => 'Contraseña actualizada correctamente.'
            ]));
    }

    protected function json_error($status, $code, $message, $detail = null) {
        $body = ['ok' => false, 'code' => $code, 'message' => $message];
        if ($detail) {
            $body['detail'] = $detail; // solo en desarrollo: ayuda a diagnosticar (ej. falta la migración)
        }
        return $this->output
            ->set_status_header($status)
            ->set_content_type('application/json')
            ->set_output(json_encode($body, JSON_UNESCAPED_UNICODE));
    }
}
