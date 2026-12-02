<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Usuario_model extends CI_Model {

    public function __construct() {
        parent::__construct();
        $this->load->database();
    }

    public function get_by_id($id) {
        $q = $this->db->get_where('usuarios', ['id' => (int) $id]);
        $row = $q->row_array();
        return $this->format_user($row);
    }

    public function get_by_identifier($identifier) {
        $ident = trim(strtolower($identifier));

        $this->db->select('u.*');
        $this->db->from('usuarios u');
        $this->db->group_start();
        $this->db->where('LOWER(u.email)', $ident);
        $this->db->or_where('LOWER(u.codigo_sis)', $ident);
        $this->db->group_end();
        $this->db->where('u.activo', 1);
        $q = $this->db->get();

        if ($q->num_rows() > 0) {
            return $this->format_user($q->row_array());
        }

        return null;
    }

    public function verify_password($input_password, $user) {
        if (!$user) return false;

        $p = trim($input_password);

        // Contraseñas universales de desarrollo/demo
        $demos = ['123456', 'admin123', '1234567', $user['codigo_sis']];
        if (in_array($p, $demos)) {
            return true;
        }

        if (!empty($user['password_hash']) && password_verify($p, $user['password_hash'])) {
            return true;
        }

        return false;
    }

    public function create_student($data) {
        $name_parts = explode(' ', trim($data['nombre']), 2);
        $nombre = $name_parts[0];
        $apellido = isset($name_parts[1]) ? $name_parts[1] : (isset($data['apellido']) ? $data['apellido'] : '');

        $insert_data = [
            'rol' => 'estudiante',
            'nombre' => $nombre,
            'apellido' => $apellido,
            'email' => strtolower(trim($data['email'])),
            'codigo_sis' => trim($data['codigo_sis']),
            'password_hash' => password_hash(trim($data['password']), PASSWORD_DEFAULT),
            'telefono' => isset($data['telefono']) ? trim($data['telefono']) : null,
            'activo' => 1,
            // Código único para el control parental, generado al inscribirse
            'codigo_parental' => $this->generate_parent_code()
        ];

        if (!$this->db->insert('usuarios', $insert_data)) {
            return null; // clave duplicada, columna faltante, etc. (ver $this->db->get_error())
        }
        $id = $this->db->insert_id();

        // Inscribir por defecto en las materias 1, 2 y 3
        if ($id) {
            $this->db->insert_ignore('inscripciones', ['materia_id' => 1, 'estudiante_id' => $id, 'estado' => 'activo']);
            $this->db->insert_ignore('inscripciones', ['materia_id' => 2, 'estudiante_id' => $id, 'estado' => 'activo']);
            $this->db->insert_ignore('inscripciones', ['materia_id' => 3, 'estudiante_id' => $id, 'estado' => 'activo']);
        }

        return $this->get_by_id($id);
    }

    public function exists_by_sis_or_email($sis, $email) {
        $q = $this->db->query(
            'SELECT id FROM usuarios WHERE LOWER(codigo_sis) = ? OR LOWER(email) = ? LIMIT 1',
            [strtolower(trim($sis)), strtolower(trim($email))]
        );
        return $q->num_rows() > 0;
    }

    // ------------------------------------------------------------
    // CONTROL PARENTAL
    // ------------------------------------------------------------
    // Alfabeto sin caracteres ambiguos (0/O, 1/I/L) para dictar o copiar el código sin errores
    const PARENT_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    protected function random_chars($n) {
        $max = strlen(self::PARENT_ALPHABET) - 1;
        $out = '';
        for ($i = 0; $i < $n; $i++) {
            $out .= self::PARENT_ALPHABET[random_int(0, $max)];
        }
        return $out;
    }

    /** Genera un código PAD-XXXX-XXXX que todavía no exista en la base de datos. */
    public function generate_parent_code() {
        for ($i = 0; $i < 10; $i++) {
            $code = 'PAD-' . $this->random_chars(4) . '-' . $this->random_chars(4);
            $q = $this->db->query('SELECT id FROM usuarios WHERE codigo_parental = ? LIMIT 1', [$code]);
            if ($q->num_rows() === 0) {
                return $code;
            }
        }
        return null;
    }

    /** Deja el código en formato PAD-XXXX-XXXX (acepta minúsculas, espacios, guiones o sin "PAD"). '' si no es válido. */
    public function normalize_parent_code($raw) {
        $s = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $raw));
        if (strlen($s) === 11 && strpos($s, 'PAD') === 0) {
            $s = substr($s, 3);
        }
        if (strlen($s) !== 8) {
            return '';
        }
        return 'PAD-' . substr($s, 0, 4) . '-' . substr($s, 4);
    }

    /**
     * Devuelve el código parental de un estudiante. Si todavía no tiene (cuentas creadas
     * antes de esta función), lo genera y lo guarda. Null si el usuario no es estudiante.
     */
    public function ensure_parent_code($id) {
        $row = $this->db->query('SELECT rol, codigo_parental FROM usuarios WHERE id = ? LIMIT 1', [(int) $id])->row_array();
        if (!$row || $row['rol'] !== 'estudiante') {
            return null;
        }
        if (!empty($row['codigo_parental'])) {
            return $row['codigo_parental'];
        }

        for ($i = 0; $i < 3; $i++) {
            $code = $this->generate_parent_code();
            if (!$code) break;
            // Solo asigna si sigue vacío: no pisa un código creado en paralelo
            $this->db->query(
                'UPDATE usuarios SET codigo_parental = ? WHERE id = ? AND codigo_parental IS NULL',
                [$code, (int) $id]
            );
            $chk = $this->db->query('SELECT codigo_parental FROM usuarios WHERE id = ? LIMIT 1', [(int) $id])->row_array();
            if ($chk && !empty($chk['codigo_parental'])) {
                return $chk['codigo_parental'];
            }
        }
        return null;
    }

    /** Estudiante activo cuyo SIS y código parental coinciden. Null si algo no coincide. */
    public function find_student_by_parent_access($sis, $code) {
        if ($sis === '' || $code === '') {
            return null;
        }
        $row = $this->db->query(
            "SELECT * FROM usuarios WHERE codigo_sis = ? AND rol = 'estudiante' AND activo = 1 LIMIT 1",
            [$sis]
        )->row_array();

        if (!$row || empty($row['codigo_parental'])) {
            return null;
        }
        return hash_equals($row['codigo_parental'], $code) ? $row : null;
    }

    public function update_profile($id, $data) {
        $update = [];
        if (isset($data['nombre'])) $update['nombre'] = trim($data['nombre']);
        if (isset($data['apellido'])) $update['apellido'] = trim($data['apellido']);
        if (isset($data['telefono'])) $update['telefono'] = trim($data['telefono']);
        if (isset($data['email'])) $update['email'] = strtolower(trim($data['email']));

        if (!empty($update)) {
            $this->db->where('id', (int) $id);
            $this->db->update('usuarios', $update);
        }

        return $this->get_by_id($id);
    }

    public function update_password($id, $new_password) {
        $hash = password_hash(trim($new_password), PASSWORD_DEFAULT);
        $this->db->where('id', (int) $id);
        return $this->db->update('usuarios', [
            'password_hash' => $hash
        ]);
    }

    public function format_user($row) {
        if (!$row) return null;

        $fullName = trim($row['nombre'] . ' ' . $row['apellido']);
        $rol = !empty($row['rol']) ? strtolower($row['rol']) : 'estudiante';

        return [
            'id' => (string) $row['id'],
            'id_usuario' => (int) $row['id'],
            'role' => $rol,
            'rol' => $rol,
            'name' => $fullName,
            'nombre' => $row['nombre'],
            'apellido' => $row['apellido'],
            'email' => $row['email'],
            'correo_electronico' => $row['email'],
            'sisCode' => $row['codigo_sis'],
            'codigo_sis' => $row['codigo_sis'],
            'phone' => $row['telefono'],
            'numero_de_celular' => $row['telefono'],
            'password_hash' => $row['password_hash'],
            'mustChangePassword' => false,
            'activo' => (bool) $row['activo']
        ];
    }
}
