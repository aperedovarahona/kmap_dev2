import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PASS, bestMap, edgesOf, progress, topicsOf } from '../lib/logic.js';
import { accessAsParent } from '../lib/parentApi.js';
import { fail } from '../alerts.js';
import KnowledgeGraph, { Legend } from '../components/KnowledgeGraph.jsx';
import ThemeSelector from '../components/ThemeSelector.jsx';
import { BitLogo } from '../components/FX.jsx';
import './ParentPortal.css';
import '../theme.css';

const statusOf = (v) =>
  v == null
    ? { label: 'Sin evaluar', cls: 'none' }
    : v < PASS
    ? { label: 'Reforzar', cls: 'bad' }
    : v < 71
    ? { label: 'En progreso', cls: 'mid' }
    : { label: 'Dominado', cls: 'good' };

const avgOf = (vals) => {
  const v = vals.filter((x) => x != null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
};

/* ------------------------------------------------------------------ */
/*  Vista del estudiante (ya autenticado el padre)                     */
/* ------------------------------------------------------------------ */
// `data` es lo que devolvió el backend: SOLO materias, grafo e intentos de este estudiante.
// Tiene la misma forma que la base local, así que se reutilizan las funciones de lib/logic.js.
function ChildView({ student, data, fetchedAt, onExit }) {
  const db = data;
  const studentId = student.id;

  const subjects = useMemo(
    () =>
      db.enrollments
        .filter((e) => e.userId === studentId)
        .map((e) => db.subjects.find((s) => s.id === e.subjectId))
        .filter(Boolean),
    [db, studentId]
  );

  const [subId, setSubId] = useState(subjects[0]?.id || null);
  const subject = subjects.find((s) => s.id === subId) || subjects[0];

  const topics = useMemo(() => (subject ? topicsOf(db, subject.id) : []), [db, subject]);
  const edges = useMemo(() => (subject ? edgesOf(db, subject.id) : []), [db, subject]);
  const values = useMemo(() => (subject ? bestMap(db, studentId, subject.id) : {}), [db, studentId, subject]);

  // Resumen general (todas las materias)
  const summary = useMemo(() => {
    const all = subjects.flatMap((s) => Object.values(bestMap(db, studentId, s.id)));
    const done = all.filter((v) => v != null);
    return {
      avg: avgOf(all),
      passed: done.filter((v) => v >= PASS).length,
      reinforce: done.filter((v) => v < PASS).length,
    };
  }, [db, studentId, subjects]);

  const rows = topics
    .map((t) => ({ ...t, score: values[t.id] ?? null }))
    .sort((a, b) => (a.score ?? 101) - (b.score ?? 101));

  return (
    <motion.div className="pp-view" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      {/* Cabecera del estudiante */}
      <div className="pp-child card">
        <div className="pp-child-avatar">{(student.name || '?').trim().charAt(0).toUpperCase()}</div>
        <div className="pp-child-info">
          <span className="pp-eyebrow">Estás viendo el avance de</span>
          <h2>{student.name}</h2>
          <span className="pp-sis">Código SIS {student.sis}</span>
        </div>
        <button type="button" className="pp-exit" onClick={onExit}>
          Cerrar acceso
        </button>
      </div>

      {/* KPIs */}
      <div className="pp-kpis">
        <div className="pp-kpi card">
          <b>{subjects.length}</b>
          <span>Materias inscritas</span>
        </div>
        <div className="pp-kpi card">
          <b>{summary.avg == null ? '—' : `${summary.avg}%`}</b>
          <span>Promedio general</span>
        </div>
        <div className="pp-kpi card">
          <b className="good">{summary.passed}</b>
          <span>Temas aprobados</span>
        </div>
        <div className="pp-kpi card">
          <b className="bad">{summary.reinforce}</b>
          <span>Temas por reforzar</span>
        </div>
      </div>

      {!subjects.length ? (
        <div className="card pp-empty">Este estudiante todavía no está inscrito en ninguna materia.</div>
      ) : (
        <>
          {/* Selector de materia */}
          <div className="pp-subjects" role="tablist" aria-label="Materias">
            {subjects.map((s) => {
              const active = s.id === subject?.id;
              return (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  className={`pp-subject ${active ? 'on' : ''}`}
                  onClick={() => setSubId(s.id)}
                >
                  <span className="pp-subject-name">{s.name}</span>
                  <span className="pp-subject-prog">{progress(db, studentId, s.id)}% aprobado</span>
                </button>
              );
            })}
          </div>

          <div className="pp-grid">
            {/* Mapa de calor */}
            <div className="card pp-graph">
              <div className="pp-graph-head">
                <h3>Mapa de calor · {subject.name}</h3>
                <span>Cada tema se colorea según la mejor nota obtenida</span>
              </div>
              <Legend />
              {topics.length ? (
                <KnowledgeGraph topics={topics} edges={edges} values={values} />
              ) : (
                <div className="pp-empty">El docente aún no creó temas para esta materia.</div>
              )}
            </div>

            {/* Detalle por tema */}
            <div className="card pp-list">
              <h3>Detalle por tema</h3>
              <p className="pp-list-sub">Ordenados de menor a mayor nota: arriba, lo que más necesita apoyo.</p>
              <ul>
                {rows.map((t) => {
                  const st = statusOf(t.score);
                  return (
                    <li key={t.id}>
                      <div className="pp-row-top">
                        <span className="pp-row-name">{t.name}</span>
                        <span className={`pp-chip ${st.cls}`}>{st.label}</span>
                      </div>
                      <div className="pp-bar">
                        <i className={st.cls} style={{ width: `${t.score ?? 0}%` }} />
                      </div>
                      <span className="pp-row-score">{t.score == null ? 'Aún no rindió el quiz' : `${t.score} pts`}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </>
      )}

      <p className="pp-readonly">
        🔒 Acceso de solo lectura · Datos al{' '}
        {fetchedAt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}. Para ver cambios nuevos, cierra el
        acceso y vuelve a ingresar.
      </p>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Página                                                             */
/* ------------------------------------------------------------------ */
export default function ParentPortal() {
  const nav = useNavigate();
  const [sis, setSis] = useState('');
  const [code, setCode] = useState('');
  const [access, setAccess] = useState(null); // { student, data, fetchedAt } — solo en memoria: al recargar se pide de nuevo
  const [busy, setBusy] = useState(false);
  const [lockUntil, setLockUntil] = useState(0);
  const [now, setNow] = useState(Date.now());

  const locked = lockUntil > now;
  useEffect(() => {
    if (!locked) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [locked]);

  const submit = async (e) => {
    e.preventDefault();
    if (locked || busy) return;
    setBusy(true);
    try {
      // El servidor valida SIS + código, aplica el límite de intentos y devuelve solo los datos de ese estudiante
      const res = await accessAsParent(sis.trim(), code.trim());
      setAccess({ student: res.student, data: res.data, fetchedAt: new Date() });
    } catch (err) {
      if (err.code === 'RATE_LIMITED' && err.retryAfter) {
        setNow(Date.now());
        setLockUntil(Date.now() + err.retryAfter * 1000);
      }
      fail(err.detail ? `${err.message} (${err.detail})` : err.message);
    } finally {
      setBusy(false);
    }
  };

  const exit = () => {
    setAccess(null);
    setSis('');
    setCode('');
  };

  const lockText = () => {
    const s = Math.ceil((lockUntil - now) / 1000);
    return s >= 60 ? `Espera ${Math.ceil(s / 60)} min…` : `Espera ${s} s…`;
  };

  return (
    <div className="pp-page">
      <header className="pp-nav">
        <BitLogo onClick={() => nav('/')} title="Volver a la portada" />
        <div className="pp-nav-right">
          <ThemeSelector />
          <button type="button" className="pp-back" onClick={() => nav('/')}>
            ← Inicio
          </button>
        </div>
      </header>

      <main className="pp-main">
        {access ? (
          <ChildView student={access.student} data={access.data} fetchedAt={access.fetchedAt} onExit={exit} />
        ) : (
          <motion.form
            className="card-glow pp-form"
            onSubmit={submit}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="pp-form-icon" aria-hidden="true">👪</div>
            <h1>Apartado para padres</h1>
            <p className="pp-form-sub">
              Consulta cómo va tu hijo o hija en cada materia. Necesitas su <b>número de estudiante (SIS)</b> y el{' '}
              <b>código para padres</b> que aparece en su perfil.
            </p>

            <label className="pp-label" htmlFor="pp-sis">Número de estudiante (SIS)</label>
            <input
              id="pp-sis"
              className="input"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Ej. 202012345"
              value={sis}
              onChange={(e) => setSis(e.target.value)}
              required
            />

            <label className="pp-label" htmlFor="pp-code">Código para padres</label>
            <input
              id="pp-code"
              className="input pp-code-input"
              autoComplete="off"
              placeholder="PAD-XXXX-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={13}
              required
            />

            <button type="submit" className="btn w-full" disabled={locked || busy}>
              {locked ? lockText() : busy ? 'Verificando…' : 'Ver mapa de calor ❯'}
            </button>

            <p className="pp-help">
              ¿No tienes el código? Pídele a tu hijo/a que lo copie desde <b>Mi Perfil › Código para padres</b>.
            </p>
          </motion.form>
        )}
      </main>
    </div>
  );
}
