import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { genCode, uid, update, useDb } from '../lib/db.js';
import { askForm, fail, info, ok } from '../alerts.js';
import Page from '../components/Page.jsx';
import {
  BooksIcon,
  TeacherIcon,
  StudentIcon,
  SmartIcon,
  SparklesIcon,
} from '../components/Icons.jsx';

export default function AdminHome() {
  const db = useDb();
  const [focusView, setFocusView] = useState('bento');
  const docentes = db.users.filter((u) => u.role === 'docente');
  const estudiantes = db.users.filter((u) => u.role === 'estudiante');

  const addTeacher = async () => {
    const v = await askForm(
      'Asignar docente',
      [
        { name: 'name', label: 'Nombre' },
        { name: 'email', label: 'Correo', type: 'email' },
        { name: 'carnet', label: 'Carnet' },
      ],
      'Crear y enviar credenciales'
    );
    if (!v) return;
    if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail('Correo no válido');
    if (
      docentes.some(
        (d) => d.carnet === v.carnet || d.name.toLowerCase() === v.name.toLowerCase()
      )
    )
      return fail('Ya existe un docente con ese nombre o carnet');
    update((d) => {
      d.users.push({
        id: uid(),
        role: 'docente',
        name: v.name,
        email: v.email,
        carnet: v.carnet,
        password: v.carnet,
        mustChange: true,
      });
    });
    info(
      'Credenciales enviadas (simulado)',
      `Se enviaron a <b>${v.email}</b>:<br>Usuario: <b>${v.name}</b><br>Contraseña inicial: su carnet`
    );
  };

  const addSubject = async () => {
    const v = await askForm('Nueva materia', [
      { name: 'name', label: 'Nombre de la materia' },
      { name: 'desc', label: 'Descripción corta' },
    ]);
    if (!v) return;
    update((d) => {
      d.subjects.push({
        id: uid(),
        name: v.name,
        desc: v.desc,
        icon: '📘',
        teacherId: null,
        code: genCode(),
      });
    });
    ok('Materia creada');
  };

  const assign = (sid, teacherId) => {
    update((d) => {
      d.subjects.find((s) => s.id === sid).teacherId = teacherId || null;
    });
    ok('Asignación actualizada');
  };

  return (
    <Page
      crumb="Admin › Panel"
      title="Panel de Administración"
      subtitle={
        <span className="inline-flex items-center gap-1.5">
          Gestiona docentes, materias y asignaciones académicas
          <SparklesIcon className="w-4 h-4 text-amber-300 inline icon-magnify" />
        </span>
      }
    >
      {/* BENTO GRID DE MÉTRICAS SUPERIORES (Tamaños asimétricos + Glassmorphism) */}
      <div className="bento-grid">
        <div className="bento-tile glass-card col-span-12 lg:col-span-6 justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300 bg-sky-400/10 border border-sky-400/25 px-2.5 py-0.5 rounded-full mb-2">
                <SparklesIcon className="w-3.5 h-3.5 icon-magnify" />
                Dirección Académica
              </span>
              <h2 className="text-xl font-extrabold text-white">Control Curricular</h2>
              <p className="text-xs text-slate-400 mt-1">
                Supervisa asignaturas, planta docente y cobertura de estudiantes en tiempo real.
              </p>
            </div>
            <div className="access-icon-box icon-magnify !w-12 !h-12 shrink-0">
              <BooksIcon className="w-6 h-6" />
            </div>
          </div>

          {/* Shared Element para enfoque de vista */}
          <div
            className="inline-flex flex-wrap gap-1 p-1 rounded-xl border w-fit mt-1"
            style={{
              background: 'rgba(15, 23, 42, 0.72)',
              borderColor: 'rgba(148, 163, 184, 0.2)',
              boxShadow: 'inset 2px 2px 6px rgba(2, 6, 23, 0.65)',
            }}
          >
            {[
              ['bento', 'Vista General'],
              ['materias', `Materias (${db.subjects.length})`],
              ['docentes', `Docentes (${docentes.length})`],
            ].map(([k, label]) => {
              const active = focusView === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFocusView(k)}
                  className="relative px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                  style={{ color: active ? '#081020' : 'var(--text-muted)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-focus-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg"
                      style={{
                        background: 'var(--neu-primary-bg)',
                        boxShadow: 'var(--neu-primary-shadow)',
                      }}
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bento-tile glass-card col-span-6 lg:col-span-3 justify-between">
          <div className="access-icon-box icon-magnify !w-10 !h-10">
            <TeacherIcon className="w-5 h-5 text-indigo-300" />
          </div>
          <div className="mt-4">
            <div className="text-xs text-slate-400 font-semibold">Planta docente</div>
            <div className="text-3xl font-black text-white mt-0.5">{docentes.length}</div>
          </div>
        </div>

        <div className="bento-tile glass-card col-span-6 lg:col-span-3 justify-between">
          <div className="access-icon-box icon-magnify !w-10 !h-10">
            <StudentIcon className="w-5 h-5 text-teal-300" />
          </div>
          <div className="mt-4">
            <div className="text-xs text-slate-400 font-semibold">Estudiantes activos</div>
            <div className="text-3xl font-black text-sky-300 mt-0.5">{estudiantes.length}</div>
          </div>
        </div>
      </div>

      {/* CROSSFADE ENTRE ENFOQUES DEL PANEL ADMIN */}
      <AnimatePresence mode="wait">
        <motion.div
          key={focusView}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
          className="bento-grid"
        >
          {(focusView === 'bento' || focusView === 'materias') && (
            <div
              className={`bento-tile glass-card ${
                focusView === 'bento' ? 'col-span-12 xl:col-span-7' : 'col-span-12'
              }`}
            >
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                <b className="text-lg text-white inline-flex items-center gap-2">
                  <BooksIcon className="w-5 h-5 text-[var(--cyan)] icon-magnify" />
                  Materias ({db.subjects.length})
                </b>
                <button type="button" className="btn text-xs sm:text-sm" onClick={addSubject}>
                  + Nueva materia
                </button>
              </div>
              {db.subjects.map((s) => (
                <div
                  key={s.id}
                  className="interactive-row flex flex-wrap items-center justify-between gap-2 px-4 py-3 mt-2.5 rounded-xl border text-sm"
                  style={{
                    background: 'rgba(15, 23, 42, 0.65)',
                    borderColor: 'rgba(148, 163, 184, 0.18)',
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border icon-magnify"
                      style={{
                        background: 'rgba(56, 189, 248, 0.12)',
                        borderColor: 'rgba(125, 211, 252, 0.3)',
                        color: 'var(--cyan)',
                      }}
                    >
                      <SmartIcon icon={s.icon} name={s.name} className="w-4 h-4" />
                    </span>
                    <div>
                      <b className="text-white block">{s.name}</b>
                      <span className="text-slate-400 text-xs">
                        {db.enrollments.filter((e) => e.subjectId === s.id).length} estudiantes · Código{' '}
                        <b style={{ color: 'var(--cyan)' }}>{s.code}</b>
                      </span>
                    </div>
                  </span>
                  <select
                    className="input !w-auto cursor-pointer"
                    value={s.teacherId || ''}
                    onChange={(e) => assign(s.id, e.target.value)}
                  >
                    <option value="">Sin docente</option>
                    {docentes.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {(focusView === 'bento' || focusView === 'docentes') && (
            <div
              className={`bento-tile glass-card ${
                focusView === 'bento' ? 'col-span-12 xl:col-span-5' : 'col-span-12'
              }`}
            >
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                <b className="text-lg text-white inline-flex items-center gap-2">
                  <TeacherIcon className="w-5 h-5 text-[var(--cyan)] icon-magnify" />
                  Docentes ({docentes.length})
                </b>
                <button type="button" className="btn text-xs sm:text-sm" onClick={addTeacher}>
                  + Asignar docente
                </button>
              </div>
              {docentes.map((d) => (
                <div
                  key={d.id}
                  className="interactive-row flex flex-wrap justify-between gap-2 px-4 py-3 mt-2.5 rounded-xl border text-sm"
                  style={{
                    background: 'rgba(15, 23, 42, 0.65)',
                    borderColor: 'rgba(148, 163, 184, 0.18)',
                  }}
                >
                  <span>
                    <b className="text-white">{d.name}</b>
                    <br />
                    <span className="text-slate-400 text-xs">{d.email}</span>
                  </span>
                  <span className="text-right text-slate-300 text-xs">
                    Carnet <b className="text-sky-300">{d.carnet}</b>
                    <br />
                    {db.subjects.filter((s) => s.teacherId === d.id).length} materias asignadas
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Page>
  );
}
