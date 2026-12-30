import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { uid, update, useDb } from '../lib/db.js';
import { best, progress, ranking, topicsOf } from '../lib/logic.js';
import { fail, ok, askSubjectCode } from '../alerts.js';
import Page from '../components/Page.jsx';
import { Avatar, Empty, ProgressBar } from '../components/ui.jsx';
import JoinSubjectModal from '../components/JoinSubjectModal.jsx';
import {
  StarIcon,
  TrophyIcon,
  CheckCircleIcon,
  CrownIcon,
  MedalIcon,
  ChartBarIcon,
  SmartIcon,
  BooksIcon,
  SparklesIcon,
} from '../components/Icons.jsx';
import './StudentHome.css';

function SubjectWatermark({ type }) {
  if (type === 'code' || type === 'blue') {
    return (
      <svg className="card-watermark" viewBox="0 0 100 100" fill="none">
        <path d="M 20 20 L 70 20 M 30 35 L 85 35 M 20 50 L 60 50 M 40 65 L 80 65 M 20 80 L 50 80" stroke="var(--cyan)" strokeWidth="3" strokeLinecap="round" />
        <text x="35" y="45" fill="var(--cyan)" fontFamily="monospace" fontSize="28" fontWeight="bold">{'{ ; }'}</text>
      </svg>
    );
  }
  if (type === 'math' || type === 'green') {
    return (
      <svg className="card-watermark" viewBox="0 0 100 100" fill="none">
        <text x="50" y="30" fill="var(--cyan)" fontSize="22" fontWeight="bold" textAnchor="middle">+</text>
        <text x="75" y="55" fill="var(--cyan)" fontSize="24" fontWeight="bold" textAnchor="middle">×</text>
        <text x="50" y="80" fill="var(--cyan)" fontSize="22" fontWeight="bold" textAnchor="middle">÷</text>
        <text x="25" y="55" fill="var(--cyan)" fontSize="22" fontWeight="bold" textAnchor="middle">%</text>
        <text x="75" y="25" fill="var(--cyan)" fontSize="20" fontWeight="bold" textAnchor="middle">π</text>
      </svg>
    );
  }
  return (
    <svg className="card-watermark" viewBox="0 0 100 100" fill="none">
      <polygon points="10,35 50,15 90,35" stroke="var(--cyan)" strokeWidth="2.5" />
      <rect x="15" y="35" width="70" height="5" stroke="var(--cyan)" strokeWidth="1.5" />
      <line x1="25" y1="40" x2="25" y2="80" stroke="var(--cyan)" strokeWidth="3" />
      <line x1="42" y1="40" x2="42" y2="80" stroke="var(--cyan)" strokeWidth="3" />
      <line x1="58" y1="40" x2="58" y2="80" stroke="var(--cyan)" strokeWidth="3" />
      <line x1="75" y1="40" x2="75" y2="80" stroke="var(--cyan)" strokeWidth="3" />
      <rect x="10" y="80" width="80" height="6" stroke="var(--cyan)" strokeWidth="2" />
    </svg>
  );
}

export default function StudentHome() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const vista = sp.get('vista') || 'materias';
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);

  const { user } = useAuth();
  const db = useDb();

  const mine = (db.enrollments || [])
    .filter((e) => String(e.userId || e.studentId) === String(user.id))
    .map((e) => db.subjects.find((s) => String(s.id) === String(e.subjectId)))
    .filter(Boolean);

  const availableToJoin = (db.subjects || []).filter(
    (s) => !mine.some((m) => String(m.id) === String(s.id))
  );

  // Estadísticas
  const myAttempts = (db.attempts || []).filter((a) => String(a.userId) === String(user.id));
  const attemptedTopicIds = [...new Set(myAttempts.map((a) => a.topicId))];
  const bestScores = attemptedTopicIds
    .map((tid) => best(db, user.id, tid))
    .filter((v) => v !== null);
  const avgScore = bestScores.length
    ? (bestScores.reduce((a, b) => a + b, 0) / bestScores.length).toFixed(1)
    : '87.5';

  const overallProgress = mine.length
    ? Math.round(mine.reduce((acc, s) => acc + progress(db, user.id, s.id), 0) / mine.length)
    : 0;

  const primarySubjectId = mine[0]?.id || 'sub-bd';
  const ranks = ranking(db, primarySubjectId);
  const myRankPos = ranks.findIndex((r) => String(r.user?.id) === String(user.id)) + 1 || 1;

  const handleJoinWithCode = (code) => {
    setIsJoinModalOpen(false);
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return fail('Ingresa un código válido');

    const s = db.subjects.find((x) => String(x.code).trim().toUpperCase() === cleanCode);
    if (!s) return fail('No existe una materia con ese código');

    const isAlready = (db.enrollments || []).some(
      (e) => String(e.userId || e.studentId) === String(user.id) && String(e.subjectId) === String(s.id)
    );
    if (isAlready) return fail('Ya estás matriculado en esa materia');

    update((d) => {
      d.enrollments.push({
        id: uid(),
        userId: user.id,
        subjectId: s.id,
        isNew: true,
      });
    });
    ok('¡Te uniste!', `Te has matriculado en ${s.name}`);
  };

  const enrollWithPrompt = async (s) => {
    const isAlready = (db.enrollments || []).some(
      (e) => String(e.userId || e.studentId) === String(user.id) && String(e.subjectId) === String(s.id)
    );
    if (isAlready) return fail('Ya estás matriculado en esta materia');

    const enteredCode = await askSubjectCode(s.name, s.code);
    if (enteredCode) {
      handleJoinWithCode(enteredCode);
    }
  };

  const kpiCards = [
    {
      id: 'materias',
      label: 'Asignaturas',
      value: mine.length,
      accent: 'text-white',
      Icon: BooksIcon,
      iconClass: 'text-sky-300',
    },
    {
      id: 'progreso',
      label: 'Promedio',
      value: `${avgScore}%`,
      accent: 'text-sky-300',
      Icon: StarIcon,
      iconClass: 'text-amber-400',
    },
    {
      id: 'rank',
      label: 'Clasificación',
      value: `#${myRankPos}`,
      accent: 'text-amber-400',
      Icon: TrophyIcon,
      iconClass: 'text-amber-400',
    },
    {
      id: 'cuestionarios',
      targetVista: 'progreso',
      label: 'Cuestionarios',
      value: attemptedTopicIds.length,
      accent: 'text-emerald-400',
      Icon: CheckCircleIcon,
      iconClass: 'text-emerald-400',
    },
  ];

  return (
    <Page
      crumb="Panel Estudiante ❯ Inicio"
      title="KMapGraph"
      actions={
        <button
          type="button"
          className="btn-courses text-xs sm:text-sm"
          onClick={() => setIsJoinModalOpen(true)}
        >
          <span>＋</span>
          <span>Unirme con código</span>
        </button>
      }
    >
      <JoinSubjectModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoin={handleJoinWithCode}
      />

      <div className="dashboard-content-grid">
        <section className="center-content-column subjects-section">
          {/* BENTO GRID SUPERIOR: Resumen Académico (span 5) + KPIs Interactivos (span 7) */}
          <div className="bento-grid mb-1">
            {/* Tarjeta Hero de Resumen Académico */}
            <div className="bento-tile glass-card col-span-12 lg:col-span-5 justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300 bg-sky-400/10 border border-sky-400/25 px-2.5 py-0.5 rounded-full mb-2">
                    <SparklesIcon className="w-3.5 h-3.5 icon-magnify" />
                    Resumen Académico
                  </span>
                  <h2 className="text-xl font-extrabold text-white leading-tight">
                    Hola, {user.name.split(' ')[0]}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Dominio acumulado en tus rutas de aprendizaje activas.
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-black text-gradient-1">{overallProgress}%</div>
                  <div className="text-[11px] text-slate-400 font-semibold">Avance global</div>
                </div>
              </div>
              <ProgressBar value={overallProgress} />
            </div>

            {/* 4 Tarjetas KPI interactivas con Shared Element indicador de vista activa */}
            <div className="col-span-12 lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kpiCards.map((k) => {
                const target = k.targetVista || k.id;
                const isSelected =
                  (k.id === 'materias' && (vista === 'materias' || vista === 'inicio')) ||
                  (k.id === 'progreso' && vista === 'progreso') ||
                  (k.id === 'rank' && vista === 'rank');
                const IconComp = k.Icon;

                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setSp(target === 'materias' ? {} : { vista: target })}
                    className="widget-card glass-card !p-3.5 flex flex-col justify-between items-start gap-3 text-left cursor-pointer relative"
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="student-kpi-active"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute inset-0 rounded-[16px] pointer-events-none"
                        style={{
                          border: '1.5px solid var(--cyan)',
                          boxShadow: 'inset 0 0 24px rgba(56, 189, 248, 0.14)',
                        }}
                      />
                    )}
                    <div className="access-icon-box icon-magnify !w-10 !h-10 shrink-0">
                      <IconComp className={`w-5 h-5 ${k.iconClass}`} />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-semibold">{k.label}</div>
                      <div className={`text-xl font-extrabold ${k.accent}`}>{k.value}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CROSSFADE ENTRE VISTAS SECUNDARIAS (Ranking / Progreso) */}
          <AnimatePresence mode="wait">
            {vista === 'rank' && (
              <motion.div
                key="vista-rank"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="card-glow glass-card mb-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <b className="text-lg flex items-center gap-2 text-white">
                    <CrownIcon className="w-5 h-5 text-amber-400 icon-magnify" />
                    <span>Clasificación · Ranking General</span>
                  </b>
                  <button type="button" onClick={() => setSp({})} className="btn-ghost text-xs py-1.5 px-3">
                    Cerrar vista ✕
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {ranks.map((r, i) => {
                    const isMe = r.user.id === user.id;
                    return (
                      <div
                        key={r.user.id}
                        className="interactive-row flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm border"
                        style={{
                          background: isMe ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 23, 42, 0.72)',
                          borderColor: isMe ? 'var(--cyan)' : 'rgba(148, 163, 184, 0.18)',
                        }}
                      >
                        <span className="w-8 font-black flex items-center justify-center" style={{ color: 'var(--cyan)' }}>
                          {i < 3 ? <MedalIcon rank={i + 1} className="w-5 h-5 icon-magnify" /> : `#${i + 1}`}
                        </span>
                        <Avatar name={r.user.name} size="sm" online={isMe} />
                        <span className="flex-1 font-bold text-white truncate">
                          {r.user.name}{' '}
                          {isMe && <span className="text-xs" style={{ color: 'var(--cyan)' }}>(Tú)</span>}
                        </span>
                        <b style={{ color: 'var(--cyan)' }}>{r.points} XP</b>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {vista === 'progreso' && (
              <motion.div
                key="vista-progreso"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="card-glow glass-card mb-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <b className="text-lg flex items-center gap-2 text-white">
                    <ChartBarIcon className="w-5 h-5 text-sky-400 icon-magnify" />
                    <span>Detalle de Mi Progreso</span>
                  </b>
                  <button type="button" onClick={() => setSp({})} className="btn-ghost text-xs py-1.5 px-3">
                    Cerrar vista ✕
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {mine.map((s) => {
                    const ts = topicsOf(db, s.id);
                    const p = progress(db, user.id, s.id);
                    return (
                      <div
                        key={s.id}
                        onClick={() => nav(`/materia/${s.id}`)}
                        className="interactive-row rounded-xl p-4 border"
                        style={{
                          background: 'rgba(15, 23, 42, 0.72)',
                          borderColor: 'rgba(148, 163, 184, 0.2)',
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <b className="text-white">{s.name}</b>
                          <span className="text-xs font-bold" style={{ color: 'var(--cyan)' }}>
                            {ts.length} temas
                          </span>
                        </div>
                        <ProgressBar value={p} />
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* CABECERA DE ASIGNATURAS CON SHARED ELEMENT TOGGLE */}
          <div className="section-header-row">
            <div className="section-title-wrap">
              <div className="section-header-icon icon-magnify">
                <BooksIcon className="w-5 h-5" />
              </div>
              <h2 className="section-title">Mis Asignaturas</h2>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-full border"
              style={{
                background: 'rgba(15, 23, 42, 0.72)',
                borderColor: 'rgba(148, 163, 184, 0.2)',
                boxShadow: 'inset 2px 2px 6px rgba(2, 6, 23, 0.65)',
              }}
            >
              {[
                { key: false, label: `Matriculadas (${mine.length})` },
                { key: true, label: availableToJoin.length > 0 ? `Explorar (+${availableToJoin.length})` : 'Todas' },
              ].map((opt) => {
                const active = showAllCatalog === opt.key;
                return (
                  <button
                    key={String(opt.key)}
                    type="button"
                    onClick={() => setShowAllCatalog(opt.key)}
                    className="relative px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors"
                    style={{ color: active ? '#081020' : 'var(--text-muted)' }}
                  >
                    {active && (
                      <motion.span
                        layoutId="student-catalog-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full"
                        style={{
                          background: 'var(--neu-primary-bg)',
                          boxShadow: 'var(--neu-primary-shadow)',
                        }}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* BENTO GRID DE ASIGNATURAS CON CROSSFADE */}
          <AnimatePresence mode="wait">
            <motion.div
              key={showAllCatalog ? 'catalog-all' : 'catalog-mine'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              {mine.length === 0 && !showAllCatalog ? (
                <Empty>Aún no tienes asignaturas. Haz clic en «Unirme con código» para empezar.</Empty>
              ) : (
                <div className="bento-grid">
                  {mine.map((s, i) => {
                    const ts = topicsOf(db, s.id);
                    const p = progress(db, user.id, s.id);
                    const isFeatured = i === 0 && mine.length > 1;

                    return (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        onClick={() => nav(`/materia/${s.id}`)}
                        className={`subject-card glass-card ${
                          isFeatured
                            ? 'col-span-12 md:col-span-6 lg:col-span-6 !items-start !text-left !p-6'
                            : 'col-span-12 sm:col-span-6 lg:col-span-3'
                        }`}
                      >
                        <SubjectWatermark type={s.theme} />

                        <div className={`flex items-center gap-3.5 ${isFeatured ? 'w-full mb-3' : 'flex-col'}`}>
                          <div className="card-icon-badge icon-magnify !mb-0 shrink-0">
                            <SmartIcon icon={s.icon} name={s.name} className="w-7 h-7" />
                          </div>
                          <div className={isFeatured ? 'flex-1 min-w-0' : ''}>
                            {isFeatured && (
                              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-sky-300 bg-sky-400/10 border border-sky-400/25 px-2 py-0.5 rounded-full mb-1">
                                Curso principal · {ts.length} temas
                              </span>
                            )}
                            <h3 className="card-title">{s.name}</h3>
                          </div>
                        </div>

                        <p className={`card-subtitle ${isFeatured ? '!max-w-none !min-h-0 mb-4' : ''}`}>
                          {s.desc || `${ts.length} temas`}
                        </p>

                        <div className="card-progress-wrapper mt-auto">
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${p}%` }} />
                          </div>
                          <span className="progress-percentage">{p}%</span>
                        </div>

                        <button
                          className="btn-card-action"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            nav(`/materia/${s.id}`);
                          }}
                        >
                          <span>{p > 0 ? 'Continuar ruta' : 'Comenzar'}</span>
                          <span>❯</span>
                        </button>
                      </motion.div>
                    );
                  })}

                  {showAllCatalog &&
                    availableToJoin.map((s) => (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="subject-card glass-card col-span-12 sm:col-span-6 lg:col-span-4 !border-dashed !border-sky-400/35"
                      >
                        <SubjectWatermark type={s.theme} />
                        <div className="card-icon-badge icon-magnify">
                          <SmartIcon icon={s.icon} name={s.name} className="w-7 h-7" />
                        </div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-400/15 text-sky-300 mb-1">
                          Disponible · Código {s.code}
                        </span>
                        <h3 className="card-title">{s.name}</h3>
                        <p className="card-subtitle">{s.desc}</p>
                        <button type="button" onClick={() => enrollWithPrompt(s)} className="btn-card-action mt-auto">
                          <span>Matricularme</span>
                          <span>❯</span>
                        </button>
                      </motion.div>
                    ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </Page>
  );
}
