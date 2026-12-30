import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../auth.jsx';
import { genCode, update, useDb } from '../lib/db.js';
import { ask, ok } from '../alerts.js';
import Page from '../components/Page.jsx';
import { Empty, Tabs } from '../components/ui.jsx';
import GraphEditor from '../components/teacher/GraphEditor.jsx';
import TopicsManager from '../components/teacher/TopicsManager.jsx';
import HeatPanel from '../components/teacher/HeatPanel.jsx';
import {
  SmartIcon,
  ShieldSecurityIcon,
  LockOpenIcon,
  ClipboardIcon,
  KnowledgeNetIcon,
  QuizQuizIcon,
  FireIcon,
} from '../components/Icons.jsx';

export default function TeacherSubject() {
  const { id } = useParams();
  const { user } = useAuth();
  const db = useDb();
  const [tab, setTab] = useState('grafo');
  const s = db.subjects.find((x) => x.id === id);
  if (!s || s.teacherId !== user.id)
    return (
      <Page crumb="Docente" title="Materia no disponible">
        <Empty>No tienes acceso a esta materia.</Empty>
      </Page>
    );

  const newCode = async () => {
    if (
      !(await ask(
        'Generar nuevo código',
        'El código anterior dejará de servir para matricularse.',
        'Generar'
      ))
    )
      return;
    const c = genCode();
    update((d) => {
      d.subjects.find((x) => x.id === id).code = c;
    });
    ok('Nuevo código', c);
  };
  const copy = () => {
    navigator.clipboard?.writeText(s.code);
    ok('Código copiado', s.code);
  };

  const isAntiCopyEnabled = Boolean(s?.antiCopy === true);

  const toggleAntiCopy = () => {
    const nextState = !isAntiCopyEnabled;

    update((d) => {
      const subject = d.subjects?.find((x) => String(x.id) === String(id) || x.code === id);
      if (subject) {
        subject.antiCopy = nextState;
      }
    });

    if (nextState) {
      ok(
        'Medidas anticopia activadas',
        'Se bloquearán capturas de pantalla, copiado/pegado y clics derechos para estudiantes en esta materia.'
      );
    } else {
      ok(
        'Medidas anticopia desactivadas',
        'Los estudiantes podrán copiar texto y navegar libremente en esta materia.'
      );
    }
  };

  return (
    <Page
      crumb={`Docente › ${s.name}`}
      backTo="/panel"
      icon={<SmartIcon icon={s.icon} name={s.name} className="w-6 h-6" />}
      title={s.name}
      subtitle={s.desc}
      actions={
        <div className="flex flex-wrap gap-2 items-center">
          {/* Toggle Switch para medidas anticopia (StudentSecurityGuard) */}
          <button
            type="button"
            onClick={toggleAntiCopy}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 border cursor-pointer select-none"
            style={{
              background: isAntiCopyEnabled ? 'rgba(var(--primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.05)',
              borderColor: isAntiCopyEnabled ? 'var(--cyan)' : 'rgba(255, 255, 255, 0.2)',
              color: isAntiCopyEnabled ? '#ffffff' : 'var(--text-muted)',
              boxShadow: isAntiCopyEnabled ? '0 0 14px rgba(var(--primary-rgb), 0.35)' : 'none',
            }}
            title={
              isAntiCopyEnabled
                ? 'Protección activa. Haz clic para permitir copia y capturas a los estudiantes.'
                : 'Protección desactivada. Haz clic para activar bloqueo anticopia para estudiantes.'
            }
          >
            {isAntiCopyEnabled ? <ShieldSecurityIcon className="w-4 h-4 text-cyan-400" /> : <LockOpenIcon className="w-4 h-4" />}
            <span className="hidden sm:inline">Anticopia:</span>
            <span style={{ color: isAntiCopyEnabled ? 'var(--cyan)' : 'var(--text-muted)' }}>
              {isAntiCopyEnabled ? 'ON' : 'OFF'}
            </span>
            <span
              className="w-9 h-5 rounded-full inline-flex items-center px-0.5 transition-colors duration-300 ml-1 shrink-0 overflow-hidden"
              style={{
                backgroundColor: isAntiCopyEnabled ? 'var(--cyan)' : '#334155',
              }}
            >
              <span
                className="w-4 h-4 rounded-full bg-white shadow-md transition-transform duration-300 pointer-events-none block"
                style={{
                  transform: isAntiCopyEnabled ? 'translateX(16px)' : 'translateX(0px)',
                }}
              />
            </span>
          </button>

          <button type="button" className="btn-ghost text-xs flex items-center gap-1.5" onClick={copy}>
            <span>Código:</span> <b className="tracking-widest" style={{ color: 'var(--cyan)' }}>{s.code}</b>
            <ClipboardIcon className="w-3.5 h-3.5 opacity-70" />
          </button>
          <button type="button" className="btn-ghost text-xs" onClick={newCode}>
            Nuevo código
          </button>
        </div>
      }
    >
      {/* Barra de estado y control de medidas anticopia */}
      <div
        className="mb-4 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all duration-300"
        style={{
          background: isAntiCopyEnabled
            ? 'rgba(var(--primary-rgb), 0.12)'
            : 'rgba(255, 255, 255, 0.03)',
          borderColor: isAntiCopyEnabled ? 'var(--cyan)' : 'rgba(255, 255, 255, 0.1)',
          boxShadow: isAntiCopyEnabled ? '0 0 16px rgba(var(--primary-rgb), 0.2)' : 'none',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border"
            style={{
              background: isAntiCopyEnabled ? 'rgba(var(--primary-rgb), 0.2)' : 'rgba(255, 255, 255, 0.05)',
              borderColor: isAntiCopyEnabled ? 'var(--cyan)' : 'rgba(255, 255, 255, 0.15)',
              color: isAntiCopyEnabled ? 'var(--cyan)' : 'var(--text-muted)',
            }}
          >
            {isAntiCopyEnabled ? <ShieldSecurityIcon className="w-5 h-5" /> : <LockOpenIcon className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              Medidas anticopia en exámenes y temas:
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                style={{
                  background: isAntiCopyEnabled ? 'var(--cyan)' : 'rgba(255, 255, 255, 0.1)',
                  color: isAntiCopyEnabled ? '#000000' : 'var(--text-muted)',
                }}
              >
                {isAntiCopyEnabled ? 'Activadas' : 'Desactivadas (Por defecto)'}
              </span>
            </div>
            <p className="text-[11px] text-muted m-0 mt-0.5">
              {isAntiCopyEnabled
                ? 'Protección estricta: bloquea PrintScreen, capturas de pantalla, F12, selección y clic derecho en el panel del estudiante.'
                : 'Protección desactivada: los estudiantes pueden copiar texto y navegar libremente en esta materia.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleAntiCopy}
          className="btn-ghost text-xs px-3.5 py-1.5 flex items-center gap-2 cursor-pointer font-bold rounded-xl transition-all"
          style={{
            borderColor: isAntiCopyEnabled ? 'var(--cyan)' : 'rgba(255, 255, 255, 0.2)',
            color: isAntiCopyEnabled ? 'var(--cyan)' : '#ffffff',
            background: isAntiCopyEnabled ? 'rgba(var(--primary-rgb), 0.15)' : 'rgba(255, 255, 255, 0.05)',
          }}
        >
          {isAntiCopyEnabled ? (
            <>
              <LockOpenIcon className="w-4 h-4" /> Desactivar medidas anticopia
            </>
          ) : (
            <>
              <ShieldSecurityIcon className="w-4 h-4" /> Activar medidas anticopia
            </>
          )}
        </button>
      </div>
      <Tabs
        layoutId="teacher-subject-tabs"
        tabs={[
          [
            'grafo',
            <span key="t-grafo" className="inline-flex items-center gap-1.5">
              <KnowledgeNetIcon className="w-4 h-4 icon-magnify" />
              <span>Editor de grafo</span>
            </span>,
          ],
          [
            'temas',
            <span key="t-temas" className="inline-flex items-center gap-1.5">
              <QuizQuizIcon className="w-4 h-4 icon-magnify" />
              <span>Temas y quiz</span>
            </span>,
          ],
          [
            'calor',
            <span key="t-calor" className="inline-flex items-center gap-1.5">
              <FireIcon className="w-4 h-4 icon-magnify" />
              <span>Mapa de calor</span>
            </span>,
          ],
        ]}
        value={tab}
        onChange={setTab}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === 'grafo' && <GraphEditor subjectId={id} />}
          {tab === 'temas' && <TopicsManager subjectId={id} />}
          {tab === 'calor' && <HeatPanel subjectId={id} />}
        </motion.div>
      </AnimatePresence>
    </Page>
  );
}
