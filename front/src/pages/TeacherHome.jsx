import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useDb } from '../lib/db.js';
import { topicsOf } from '../lib/logic.js';
import { ok } from '../alerts.js';
import Page from '../components/Page.jsx';
import { Empty } from '../components/ui.jsx';
import {
  SmartIcon,
  ShieldSecurityIcon,
  LockOpenIcon,
  ClipboardIcon,
  BooksIcon,
  StudentIcon,
  SparklesIcon,
} from '../components/Icons.jsx';

export default function TeacherHome() {
  const nav = useNavigate();
  const { user } = useAuth();
  const db = useDb();
  const [filter, setFilter] = useState('all');

  const mine = db.subjects.filter((s) => s.teacherId === user.id);
  const totalTopics = mine.reduce((acc, s) => acc + topicsOf(db, s.id).length, 0);
  const totalStudents = mine.reduce(
    (acc, s) => acc + db.enrollments.filter((e) => e.subjectId === s.id).length,
    0
  );
  const protectedCount = mine.filter((s) => s.antiCopy === true).length;

  const filtered = mine.filter((s) => {
    if (filter === 'on') return s.antiCopy === true;
    if (filter === 'off') return s.antiCopy !== true;
    return true;
  });

  const copy = (e, code) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    ok('Código copiado', code);
  };

  return (
    <Page
      crumb="Docente › Inicio"
      title={`¡Hola, ${user.name}!`}
      subtitle="Gestiona tus materias, grafos de conocimiento, materiales y mapa de calor adaptativo"
    >
      {/* BENTO GRID DE RESUMEN DOCENTE (Glassmorphism en página principal del panel) */}
      <div className="bento-grid">
        <div className="bento-tile glass-card col-span-12 lg:col-span-6 justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300 bg-sky-400/10 border border-sky-400/25 px-2.5 py-0.5 rounded-full mb-2">
                <SparklesIcon className="w-3.5 h-3.5 icon-magnify" />
                Gestión Académica
              </span>
              <h2 className="text-xl font-extrabold text-white">Panel Docente</h2>
              <p className="text-xs text-slate-400 mt-1">
                Administra prerrequisitos del grafo, evaluaciones con IA y analítica de tus asignaturas.
              </p>
            </div>
            <div className="access-icon-box icon-magnify !w-12 !h-12 shrink-0">
              <BooksIcon className="w-6 h-6" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {/* Shared Element Filter Tabs */}
            <div
              className="inline-flex flex-wrap gap-1 p-1 rounded-xl border"
              style={{
                background: 'rgba(15, 23, 42, 0.72)',
                borderColor: 'rgba(148, 163, 184, 0.2)',
                boxShadow: 'inset 2px 2px 6px rgba(2, 6, 23, 0.65)',
              }}
            >
              {[
                ['all', `Todas (${mine.length})`],
                ['on', `Anticopia ON (${protectedCount})`],
                ['off', `Libres (${mine.length - protectedCount})`],
              ].map(([k, label]) => {
                const active = filter === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    className="relative px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    style={{ color: active ? '#081020' : 'var(--text-muted)' }}
                  >
                    {active && (
                      <motion.span
                        layoutId="teacher-filter-pill"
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
        </div>

        <div className="bento-tile glass-card col-span-6 lg:col-span-3 justify-between">
          <div className="access-icon-box icon-magnify !w-10 !h-10">
            <StudentIcon className="w-5 h-5 text-sky-300" />
          </div>
          <div className="mt-4">
            <div className="text-xs text-slate-400 font-semibold">Estudiantes inscritos</div>
            <div className="text-3xl font-black text-white mt-0.5">{totalStudents}</div>
          </div>
        </div>

        <div className="bento-tile glass-card col-span-6 lg:col-span-3 justify-between">
          <div className="access-icon-box icon-magnify !w-10 !h-10">
            <ShieldSecurityIcon className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="mt-4">
            <div className="text-xs text-slate-400 font-semibold">Temas en grafos</div>
            <div className="text-3xl font-black text-sky-300 mt-0.5">{totalTopics}</div>
          </div>
        </div>
      </div>

      {/* CROSSFADE + BENTO GRID DE MATERIAS */}
      <AnimatePresence mode="wait">
        <motion.div
          key={filter}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
        >
          {filtered.length === 0 ? (
            <Empty>
              {mine.length === 0
                ? 'El administrador aún no te asignó materias.'
                : 'No hay materias que coincidan con este filtro.'}
            </Empty>
          ) : (
            <div className="bento-grid">
              {filtered.map((s, i) => {
                const isFeatured = i === 0 && filtered.length > 1;
                const topicsCount = topicsOf(db, s.id).length;
                const studentsCount = db.enrollments.filter((e) => e.subjectId === s.id).length;
                const antiCopyOn = s.antiCopy === true;

                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`bento-tile glass-card gap-3 p-5 ${
                      isFeatured
                        ? 'col-span-12 lg:col-span-7 justify-between'
                        : 'col-span-12 sm:col-span-6 lg:col-span-5 justify-between'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="card-icon-badge icon-magnify !w-14 !h-14 !mb-0 shrink-0">
                          <SmartIcon icon={s.icon} name={s.name} className="w-7 h-7" />
                        </div>
                        <div className="min-w-0">
                          {isFeatured && (
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/10 border border-amber-400/25 px-2 py-0.5 rounded-full mb-1">
                              Materia destacada
                            </span>
                          )}
                          <b className="text-lg sm:text-xl text-white block truncate">{s.name}</b>
                          <span className="text-xs font-semibold" style={{ color: 'var(--cyan)' }}>
                            {topicsCount} temas • {studentsCount} estudiantes
                          </span>
                        </div>
                      </div>

                      <span
                        className="px-2.5 py-1 rounded-full font-bold text-[11px] border inline-flex items-center gap-1.5 shrink-0"
                        style={{
                          background: antiCopyOn ? 'rgba(56, 189, 248, 0.12)' : 'rgba(148, 163, 184, 0.08)',
                          borderColor: antiCopyOn ? 'var(--cyan)' : 'rgba(148, 163, 184, 0.25)',
                          color: antiCopyOn ? 'var(--cyan)' : 'var(--text-muted)',
                        }}
                        title={antiCopyOn ? 'Medidas anticopia activas' : 'Medidas anticopia desactivadas'}
                      >
                        {antiCopyOn ? (
                          <>
                            <ShieldSecurityIcon className="w-3.5 h-3.5 icon-magnify" /> Anticopia ON
                          </>
                        ) : (
                          <>
                            <LockOpenIcon className="w-3.5 h-3.5 icon-magnify" /> Libre
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {s.desc}
                    </p>

                    <div className="grid sm:grid-cols-2 gap-2.5 pt-2 mt-auto">
                      <button
                        type="button"
                        onClick={(e) => copy(e, s.code)}
                        className="btn-ghost text-xs flex items-center justify-center gap-1.5 py-2.5"
                      >
                        <span>Código:</span>
                        <b className="tracking-widest" style={{ color: 'var(--cyan)' }}>{s.code}</b>
                        <ClipboardIcon className="w-3.5 h-3.5 opacity-80 icon-magnify" />
                      </button>
                      <button
                        type="button"
                        className="btn text-xs sm:text-sm py-2.5"
                        onClick={() => nav(`/materia/${s.id}`)}
                      >
                        <span>Gestionar Materia</span>
                        <span>→</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Page>
  );
}
