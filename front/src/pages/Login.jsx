import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../auth.jsx';
import { fail, info } from '../alerts.js';
import { Tabs } from '../components/ui.jsx';
import RobotMascotStatic from '../components/RobotMascotStatic.jsx';
import { BitLogo, Line } from '../components/FX.jsx';
import { StudentIcon, TeacherIcon, AdminIcon, LockIcon, RobotBotIcon } from '../components/Icons.jsx';
import './Login.css';
import '../theme.css';

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState('estudiante');
  const [mode, setMode] = useState('login');
  const [passFocus, setPassFocus] = useState(false);
  const [f, setF] = useState({
    ident: '',
    password: '',
    name: '',
    sis: '',
    email: '',
    confirm: '',
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const reg = role === 'estudiante' && mode === 'register';

  const submit = (e) => {
    e.preventDefault();
    try {
      const u = reg ? register(f) : login(role, f.ident, f.password);
      if (u.mustChange)
        info(
          'Contraseña por defecto',
          'Tu contraseña inicial es tu carnet. Cámbiala desde <b>Mi Perfil</b>.'
        );
      nav('/panel');
    } catch (err) {
      fail(err.message);
    }
  };

  const quickLogin = (r, ident, pass) => {
    setRole(r);
    setMode('login');
    setF((prev) => ({ ...prev, ident, password: pass }));
    try {
      login(r, ident, pass);
      nav('/panel');
    } catch (err) {
      fail(err.message);
    }
  };

  const badgeText = passFocus
    ? 'Acceso privado · Protegiendo tu clave'
    : 'Tutor académico interactivo KMAP';

  return (
    <div className="login-page-wrapper">
      <div className="login-content-grid">
        {/* Lado izquierdo: mascota estática */}
        <div className="login-mascot-column">
          <div className="login-mascot-float">
            <RobotMascotStatic size="xl" />
          </div>
          <div className="login-mascot-badge glass-card mt-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-wide" style={{ color: 'var(--cyan)' }}>
              {passFocus ? (
                <LockIcon className="w-4 h-4 icon-magnify" />
              ) : (
                <RobotBotIcon className="w-4 h-4 icon-magnify" />
              )}
              <Line text={badgeText} kind="" />
            </span>
          </div>
        </div>

        {/* Lado derecho: tarjeta Glassmorphism */}
        <div className="login-form-column">
          <motion.form
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={submit}
            className="card-glow glass-card w-full flex flex-col gap-4 p-8"
          >
            {/* Header del Formulario */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'rgba(148, 163, 184, 0.18)' }}>
              <BitLogo onClick={() => nav('/')} title="Volver a la portada" />
              <button
                type="button"
                onClick={() => nav('/')}
                className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1 font-semibold whitespace-nowrap"
                title="Volver a la página principal"
              >
                ← Inicio
              </button>
            </div>

            <h1 className="login-title" style={{ color: 'var(--text-main)' }}>
              <Line text={reg ? 'Crea tu cuenta' : '¡Hola de nuevo!'} kind="l-wave" />
            </h1>

            <p className="login-subtitle">
              Explora tu grafo de conocimiento, realiza quizzes adaptativos y descubre tu ruta de
              aprendizaje con nuestro tutor académico inteligente.
            </p>

            {/* Shared Element Tabs */}
            <Tabs
              layoutId="login-role-pill"
              tabs={[
                [
                  'estudiante',
                  <span key="est" className="inline-flex items-center gap-1.5">
                    <StudentIcon className="w-4 h-4 icon-magnify" />
                    <span>Estudiante</span>
                  </span>,
                ],
                [
                  'docente',
                  <span key="doc" className="inline-flex items-center gap-1.5">
                    <TeacherIcon className="w-4 h-4 icon-magnify" />
                    <span>Docente</span>
                  </span>,
                ],
                [
                  'admin',
                  <span key="adm" className="inline-flex items-center gap-1.5">
                    <AdminIcon className="w-4 h-4 icon-magnify" />
                    <span>Admin</span>
                  </span>,
                ],
              ]}
              value={role}
              onChange={(r) => {
                setRole(r);
                setMode('login');
              }}
            />

            {/* Crossfade al cambiar de rol o modo Login/Registro */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${role}-${mode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col gap-3.5"
              >
                {reg && (
                  <>
                    <input
                      className="input"
                      placeholder="Nombre completo"
                      value={f.name}
                      onChange={set('name')}
                      required
                    />
                    <input
                      className="input"
                      placeholder="Código SIS (ej. 202012345)"
                      inputMode="numeric"
                      value={f.sis}
                      onChange={set('sis')}
                      required
                    />
                    <input
                      className="input"
                      type="email"
                      placeholder="Correo institucional (@est.umss.edu)"
                      value={f.email}
                      onChange={set('email')}
                      required
                    />
                  </>
                )}

                {!reg && (
                  <input
                    className="input"
                    placeholder={
                      role === 'estudiante'
                        ? 'Código SIS o correo (ej. 202012345)'
                        : role === 'docente'
                        ? 'Usuario, correo o carnet (ej. docente@demo.com o 1234567)'
                        : 'Usuario admin (ej. admin)'
                    }
                    value={f.ident}
                    onChange={set('ident')}
                    required
                  />
                )}

                <input
                  className="input"
                  type="password"
                  placeholder="Contraseña"
                  value={f.password}
                  onChange={set('password')}
                  onFocus={() => setPassFocus(true)}
                  onBlur={() => setPassFocus(false)}
                  required
                />

                {reg && (
                  <input
                    className="input"
                    type="password"
                    placeholder="Repite la contraseña"
                    value={f.confirm}
                    onChange={set('confirm')}
                    onFocus={() => setPassFocus(true)}
                    onBlur={() => setPassFocus(false)}
                    required
                  />
                )}

                <button type="submit" className="btn w-full mt-1">
                  {reg ? 'Crear cuenta ❯' : 'Iniciar sesión ❯'}
                </button>

                {role === 'estudiante' && (
                  <button
                    type="button"
                    className="text-sm font-semibold hover:underline cursor-pointer transition-colors"
                    style={{ color: 'var(--cyan)' }}
                    onClick={() => setMode(reg ? 'login' : 'register')}
                  >
                    {reg ? 'Ya tengo cuenta · Iniciar sesión' : 'Registrarme como nuevo estudiante'}
                  </button>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="border-t pt-4 mt-2" style={{ borderColor: 'rgba(148, 163, 184, 0.18)' }}>
              <div className="text-xs mb-2.5 font-semibold" style={{ color: 'var(--text-muted)' }}>
                Acceso rápido cuentas Demo (1 clic):
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickLogin('estudiante', '202012345', '123456')}
                  className="btn-ghost text-xs py-2 flex flex-col items-center gap-0.5"
                >
                  <span className="font-bold" style={{ color: 'var(--cyan)' }}>Estudiante</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>202012345</span>
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin('docente', 'docente@demo.com', '1234567')}
                  className="btn-ghost text-xs py-2 flex flex-col items-center gap-0.5"
                >
                  <span className="font-bold" style={{ color: 'var(--cyan)' }}>Docente</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>docente@demo.com</span>
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin('admin', 'admin', 'admin123')}
                  className="btn-ghost text-xs py-2 flex flex-col items-center gap-0.5"
                >
                  <span className="font-bold" style={{ color: 'var(--cyan)' }}>Admin</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>admin</span>
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      </div>
    </div>
  );
}
