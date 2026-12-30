import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { useAuth } from '../auth.jsx';
import './LandingPage.css';
import '../theme.css';
import RobotMascotStatic from '../components/RobotMascotStatic';
import {
  KnowledgeNetIcon,
  LightningIcon,
  RobotBotIcon,
  FireIcon,
  ChartBarIcon,
  SparklesIcon,
  CheckCircleIcon,
  BooksIcon,
} from '../components/Icons.jsx';

// Vive mientras la pestaña esté abierta: al terminar NO vuelve a escribir (solo con F5)
let typingFinished = false;
const FULL_TEXT = 'EVALÚA EL APRENDIZAJE.';
const ERROR_AT = 15;
const ERROR_CHAR = 'S';

const TOPICS = [
  'Bases de Datos',
  'Programación I',
  'Álgebra Lineal',
  'Estructuras de Datos',
  'Cálculo',
  'Algoritmos',
  'Lógica',
  'Estadística',
  'Modelado Relacional',
  'SQL',
];

// Datos basados en literatura pedagógica verificable (sin símbolos raros)
const EVIDENCE = [
  {
    big: '84%',
    label: 'Aprendizaje por dominio',
    text: 'En el estudio de Bloom (1984), los estudiantes que dominaban cada tema antes de avanzar superaron al 84% de un aula convencional.',
    src: 'Bloom, 1984 - Educational Researcher',
    span: 'bento-ev-wide',
  },
  {
    big: '61%',
    vs: '40%',
    label: 'Recuerdo a una semana',
    text: 'En Roediger y Karpicke (2006), practicar recuperando lo aprendido mediante evaluaciones logró 61% de retención frente a 40% al solo releer.',
    src: 'Roediger y Karpicke, 2006 - Psychological Science',
    span: 'bento-ev-std',
  },
  {
    big: '+14 pts',
    label: 'Ganancia con guía personalizada',
    text: 'Un metaanálisis de 96 estudios aleatorizados reportó una mejora promedio de 0.37 desviaciones estándar (alrededor de 14 puntos percentiles).',
    src: 'Nickow, Oreopoulos y Quan, 2020 - NBER',
    span: 'bento-ev-full',
  },
];

const SLIDES = [
  {
    id: 'diagnostico',
    Icon: ChartBarIcon,
    tag: 'Paso 01 - Evaluación por tema',
    title: 'Diagnóstico',
    text: 'Cuestionarios breves por tema miden tu dominio real e identifican qué fundamentos necesitas reforzar.',
  },
  {
    id: 'mapa',
    Icon: KnowledgeNetIcon,
    tag: 'Paso 02 - Estructura curricular',
    title: 'Mapa de conocimiento',
    text: 'Cada tema se conecta con sus prerrequisitos. El grafo muestra con claridad el nodo base de tu dificultad.',
  },
  {
    id: 'ruta',
    Icon: SparklesIcon,
    tag: 'Paso 03 - Camino óptimo',
    title: 'Ruta personalizada',
    text: 'Estudias en el orden correcto y accedes a los materiales de cada tema para cerrar brechas conceptuales.',
  },
  {
    id: 'retencion',
    Icon: CheckCircleIcon,
    tag: 'Paso 04 - Consolidación',
    title: 'Seguimiento continuo',
    text: 'Retroalimentación inmediata en cada intento, historial de notas y recomendaciones guiadas para consolidar lo aprendido.',
  },
];

const FEATURES = [
  {
    Icon: KnowledgeNetIcon,
    tag: 'Prerrequisitos',
    title: 'Grafos de Conocimiento',
    text: 'Visualiza tu materia como un mapa estructurado de prerrequisitos y detecta qué fundamento necesitas reforzar antes de avanzar.',
    span: 'bento-span-7',
    highlight: 'Detección clara de vacíos en temas base',
  },
  {
    Icon: LightningIcon,
    tag: 'Cuestionarios',
    title: 'Evaluaciones y Recomendaciones',
    text: 'Cuestionarios por tema con generación asistida por IA y recomendaciones personalizadas según tus respuestas y prerrequisitos.',
    span: 'bento-span-5',
  },
  {
    Icon: RobotBotIcon,
    tag: 'Asistencia IA',
    title: 'KMap Tutor IA (Gemini)',
    text: 'Un asistente académico que analiza tus evaluaciones para orientarte sobre qué tema repasar o cuál es tu siguiente paso.',
    span: 'bento-span-5',
  },
  {
    Icon: FireIcon,
    tag: 'Analítica Docente',
    title: 'Panel del Docente',
    text: 'Editor visual de grafos, gestión de materiales y mapas de calor por nodo para ver qué concepto requiere refuerzo en tu curso.',
    span: 'bento-span-7',
    highlight: 'Seguimiento claro del rendimiento por grupo',
  },
];

let logoTyped = false;
const mixAcad = (k = 0) => (k % 2 === 0 ? 'var(--cyan)' : 'var(--blue)');

const Hop = ({ text, kind, offset = 0 }) =>
  text.split('').map((c, i) => (
    <span className="hop" key={i}><span className={`lc ${kind}`} style={{ '--i': i + offset }}>{c}</span></span>
  ));

const Line = ({ text, kind, base = 0 }) => {
  let n = base;
  return text.split(' ').map((w, wi) => {
    const el = (<React.Fragment key={wi}>{wi > 0 && ' '}<span className="w"><Hop text={w} kind={kind} offset={n} /></span></React.Fragment>);
    n += w.length + 1;
    return el;
  });
};

const TypeLine = ({ text, typedLen, showErr, errAt, done }) => {
  let start = 0;
  return text.split(' ').map((word, wi) => {
    const s = start; start += word.length + 1;
    const n = Math.max(0, Math.min(word.length, typedLen - s));
    const err = showErr && errAt >= s && errAt < s + word.length && typedLen === errAt;
    const cursor = !done && typedLen >= s && typedLen <= s + word.length;
    return (
      <React.Fragment key={wi}>
        {wi > 0 && ' '}
        <span className="w">
          <span className="w-ghost">{word}</span>
          <span className="w-live">
            <Hop text={word.slice(0, n)} kind="l-wave2" offset={s} />
            {err && <span className="tw-error">{ERROR_CHAR}</span>}
            {cursor && <span className="typewriter-cursor">|</span>}
          </span>
        </span>
      </React.Fragment>
    );
  });
};

const LogoText = ({ len }) => {
  const t = 'KMapGraph';
  return t.split('').map((c, i) => {
    if (c === ' ') return <span className="logo-gap" key={i} />;
    const isGraph = i >= 4;
    return (
      <React.Fragment key={i}>
        <span className="hop"><span className={`lc ${isGraph ? '' : 'logo-white'} ${i >= len ? 'off' : ''}`} style={isGraph ? { color: mixAcad(i - 4) } : undefined}>{c}</span></span>
        {i === len - 1 && len < t.length && <i className="logo-caret" />}
      </React.Fragment>
    );
  });
};

const ArrowIcon = ({ direction = 'right' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-4 h-4 inline-block"
    aria-hidden="true"
  >
    {direction === 'left' ? (
      <polyline points="15 18 9 12 15 6" />
    ) : (
      <polyline points="9 18 15 12 9 6" />
    )}
  </svg>
);

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const rootRef = useRef(null);
  const heroRef = useRef(null);
  const [logoLen, setLogoLen] = useState(logoTyped ? 9 : 0);

  // Parallax multicapa en el Hero (scroll de ventana)
  const { scrollY } = useScroll();
  const layerMeshY = useTransform(scrollY, [0, 720], [0, 110]);
  const layerConstellationY = useTransform(scrollY, [0, 720], [0, 165]);
  const layerShapesY = useTransform(scrollY, [0, 720], [0, -85]);
  const layerRobotY = useTransform(scrollY, [0, 720], [0, -35]);
  const layerOpacity = useTransform(scrollY, [0, 680], [1, 0.25]);

  useEffect(() => {
    if (logoTyped) return;
    const t = setInterval(() => setLogoLen((n) => { if (n >= 9) { clearInterval(t); logoTyped = true; return n; } return n + 1; }), 110);
    return () => clearInterval(t);
  }, []);

  /* ---------- Typewriter ---------- */
  const [typed, setTyped] = useState(typingFinished ? FULL_TEXT : '');
  const [showError, setShowError] = useState(false);
  const [isTypingDone, setIsTypingDone] = useState(typingFinished);

  useEffect(() => {
    if (typingFinished) return;
    let cancelled = false, timer;
    const wait = (ms) => new Promise((res) => { timer = setTimeout(res, ms); });
    setTyped(''); setShowError(false);
    (async () => {
      await wait(900);
      for (let i = 1; i <= FULL_TEXT.length; i++) {
        if (i - 1 === ERROR_AT) {
          await wait(250); if (cancelled) return;
          setShowError(true);
          await wait(750); if (cancelled) return;
          setShowError(false);
          await wait(250); if (cancelled) return;
        }
        setTyped(FULL_TEXT.slice(0, i));
        await wait(75); if (cancelled) return;
      }
      typingFinished = true;
      setIsTypingDone(true);
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  /* ---------- Slider "Cómo funciona" con Crossfade ---------- */
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), 5500);
    return () => clearTimeout(t);
  }, [slide, paused]);

  /* ---------- Aparición al hacer scroll ---------- */
  useEffect(() => {
    if (!rootRef.current) return;
    const els = rootRef.current.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const onCardMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  const currentSlide = SLIDES[slide];
  const CurrentSlideIcon = currentSlide.Icon;

  return (
    <div className="landing-container" ref={rootRef}>
      <div className="bg-grid" />
      <div className="bg-watermark">KMAP</div>

      {/* NAVBAR */}
      <nav className="landing-navbar">
        <div className="landing-logo" onClick={() => navigate('/')} aria-label="KMapGraph">
          <div className="logo-icon icon-magnify">
            <span className="logo-ring" />
            <svg viewBox="0 0 100 100" fill="none">
              <defs><linearGradient id="gradLogo" x1="20" y1="30" x2="80" y2="80"><stop offset="0%" style={{ stopColor: 'var(--cyan)' }} /><stop offset="100%" style={{ stopColor: 'var(--blue)' }} /></linearGradient></defs>
              <line x1="50" y1="16" x2="50" y2="28" style={{ stroke: 'var(--cyan)' }} strokeWidth="4" strokeLinecap="round" />
              <circle cx="50" cy="12" r="6" style={{ fill: 'var(--cyan)' }} className="logo-antenna" />
              <rect x="14" y="28" width="72" height="58" rx="25" fill="url(#gradLogo)" />
              <rect x="25" y="38" width="50" height="36" rx="15" fill="#0b1120" />
              <g className="logo-eyes">
                <path d="M34 58 Q40 47 46 58" style={{ stroke: 'var(--cyan)' }} strokeWidth="5" strokeLinecap="round" />
                <path d="M54 58 Q60 47 66 58" style={{ stroke: 'var(--cyan)' }} strokeWidth="5" strokeLinecap="round" />
              </g>
            </svg>
          </div>
          <div className="logo-col">
            <span className="logo-text"><LogoText len={logoLen} /></span>
            <span className="logo-tag">Aprendizaje adaptativo</span>
          </div>
        </div>

        <div className="landing-nav-buttons flex items-center gap-3">
          {user ? (
            <button className="btn-nav-register inline-flex items-center gap-1.5" onClick={() => navigate('/panel')}>
              <span>Ir a mi Panel</span>
              <ArrowIcon direction="right" />
            </button>
          ) : (
            <>
              <button className="btn-nav-login" onClick={() => navigate('/login')}>
                Iniciar Sesión
              </button>
              <button className="btn-nav-register" onClick={() => navigate('/login')}>
                Registrarse
              </button>
            </>
          )}
        </div>
      </nav>

      {/* HERO CON PARALLAX MULTICAPA EN EL FONDO */}
      <header className="landing-hero" ref={heroRef}>
        {/* Capa Parallax 1 (profunda): Gradient Mesh focal */}
        <motion.div
          className="hero-parallax-mesh"
          style={{ y: layerMeshY, opacity: layerOpacity }}
          aria-hidden="true"
        />

        {/* Capa Parallax 2 (media): Red de conocimiento geométrica SVG */}
        <motion.svg
          className="hero-parallax-constellation"
          style={{ y: layerConstellationY, opacity: layerOpacity }}
          viewBox="0 0 1200 620"
          fill="none"
          aria-hidden="true"
        >
          <g stroke="rgba(125, 211, 252, 0.14)" strokeWidth="1.2">
            <path d="M80 120 L260 190 L440 110 L690 210 L920 125 L1120 220" />
            <path d="M160 470 L380 390 L610 460 L860 360 L1080 450" />
            <path d="M260 190 L380 390" />
            <path d="M690 210 L610 460" />
            <path d="M920 125 L860 360" />
          </g>
          {[
            [80, 120], [260, 190], [440, 110], [690, 210], [920, 125], [1120, 220],
            [160, 470], [380, 390], [610, 460], [860, 360], [1080, 450],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx % 3 === 0 ? 5 : 3.5}
              fill={idx % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(129, 140, 248, 0.45)'}
            />
          ))}
        </motion.svg>

        {/* Capa Parallax 3 (cercana): Anillos geométricos limpios */}
        <motion.svg
          className="hero-parallax-constellation"
          style={{ y: layerShapesY }}
          viewBox="0 0 1200 620"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="140" cy="140" r="68" stroke="rgba(56, 189, 248, 0.08)" strokeWidth="1.2" />
          <circle cx="1040" cy="160" r="96" stroke="rgba(99, 102, 241, 0.09)" strokeWidth="1.2" />
          <circle cx="520" cy="520" r="54" stroke="rgba(45, 212, 191, 0.08)" strokeWidth="1.2" />
          <rect x="780" y="420" width="84" height="84" rx="20" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1.2" />
        </motion.svg>

        <div className="hero-content">
          <div className="hero-badge glass-card enter" style={{ '--d': '0s' }}>
            <span className="pulse-dot" />
            <BooksIcon className="w-3.5 h-3.5 icon-magnify" />
            <span>Plataforma académica de aprendizaje adaptativo</span>
          </div>

          <h1 className="hero-title" aria-label="No estudies más horas. Evalúa el aprendizaje.">
            <span className="title-solid enter" style={{ '--d': '0.15s' }} aria-hidden="true">
              <Line text="NO ESTUDIES MÁS HORAS." kind="l-wave2" base={0} />
            </span>
            <span className="hero-typewriter-container enter" style={{ '--d': '0.3s' }} aria-hidden="true">
              <TypeLine text={FULL_TEXT} typedLen={typed.length} showErr={showError} errAt={ERROR_AT} done={isTypingDone} />
            </span>
          </h1>

          <p className="hero-subtitle enter" style={{ '--d': '0.45s' }}>
            KMapGraph organiza tus materias como un grafo de conocimiento: identifica qué tema base te falta,
            te muestra la ruta más clara para reforzarlo y te guía con evaluaciones y apoyo de IA.
          </p>

          <div className="hero-cta enter" style={{ '--d': '0.6s' }}>
            <button
              className="btn-primary inline-flex items-center gap-2"
              onClick={() => navigate(user ? '/panel' : '/login')}
            >
              <span>{user ? 'Ir a mi Panel' : 'Empieza gratis ahora'}</span>
              <ArrowIcon direction="right" />
            </button>
            <button className="btn-secondary" onClick={() => document.getElementById('como-funciona').scrollIntoView({ behavior: 'smooth' })}>
              Ver cómo funciona
            </button>
          </div>

          <div className="hero-stats enter" style={{ '--d': '0.75s' }}>
            {EVIDENCE.map((e, i) => (
              <div className="stat-item glass-card" key={i}>
                <div className={`stat-value text-gradient-${i + 1}`}>{e.big}</div>
                <div className="stat-label">{e.label}</div>
              </div>
            ))}
          </div>
          <p className="stat-footnote enter" style={{ '--d': '0.85s' }}>
            Referencia de estudios pedagógicos sobre dominio, práctica de recuperación y tutoría (ver fuentes más abajo). No representan métricas propias de la plataforma.
          </p>
        </div>

        <motion.div className="hero-robot-static enter" style={{ '--d': '0.3s', y: layerRobotY }}>
          <RobotMascotStatic size="xl" />
        </motion.div>
      </header>

      {/* CINTA DE MATERIAS */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...TOPICS, ...TOPICS].map((t, i) => (
            <span key={i}>
              {t}
              <b className="inline-block w-1.5 h-1.5 rounded-full bg-sky-400/70 align-middle mx-4" />
            </span>
          ))}
        </div>
      </div>

      {/* PROBLEMA + GRAFO ANIMADO */}
      <section className="landing-value-prop">
        <div className="value-container">
          <div className="value-text reveal">
            <h2 className="section-title-gradient">EL PROBLEMA NO ERES TÚ. ES EL MÉTODO.</h2>
            <p>
              En una clase tradicional todos avanzan al mismo ritmo, aunque queden vacíos en los fundamentos. Bloom lo estudió en 1984: quienes
              consolidaban cada tema antes de pasar al siguiente obtenían resultados mucho mejores. KMapGraph usa <strong>grafos de conocimiento</strong> para
              localizar el prerrequisito exacto que te frena y reforzarlo paso a paso.
            </p>
            <ul className="value-list">
              <li>
                <span className="check-icon icon-magnify">
                  <CheckCircleIcon className="w-4 h-4" />
                </span>
                Detecta vacíos en temas base antes de avanzar a contenidos complejos.
              </li>
              <li>
                <span className="check-icon icon-magnify">
                  <CheckCircleIcon className="w-4 h-4" />
                </span>
                Rutas guiadas según los prerrequisitos de cada asignatura.
              </li>
              <li>
                <span className="check-icon icon-magnify">
                  <CheckCircleIcon className="w-4 h-4" />
                </span>
                Optimiza tu tiempo de estudio enfocándote en lo que necesitas reforzar.
              </li>
            </ul>
          </div>
          <div className="value-visual reveal" style={{ '--d': '0.15s' }}>
            <div className="graph-demo glass-card">
              <svg viewBox="0 0 440 385" role="img" aria-label="Grafo con un vacío detectado y la ruta más corta para resolverlo">
                <defs>
                  <linearGradient id="gPath" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" style={{ stopColor: 'var(--cyan)' }} /><stop offset="100%" style={{ stopColor: 'var(--blue)' }} /></linearGradient>
                </defs>
                <g className="g-edges" stroke="rgba(148, 163, 184, 0.35)" strokeWidth="2" fill="none">
                  <path d="M220 65 L140 148" />
                  <path d="M220 65 L300 148" />
                  <path d="M140 148 L140 248" />
                  <path d="M300 148 L300 248" />
                  <path d="M140 248 L220 325" />
                  <path d="M300 248 L220 325" />
                </g>
                <path className="g-route" d="M220 65 L140 148 L140 248 L220 325" stroke="url(#gPath)" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                {[
                  [220, 65, 'Base', 'ok', 0, -34, 'middle'],
                  [140, 148, 'Intermedio', 'ok', -34, 5, 'end'],
                  [300, 148, 'Vacío', 'err', 42, 5, 'start'],
                  [140, 248, 'Práctica', 'ok', -34, 5, 'end'],
                  [300, 248, 'Aplicación', '', 34, 5, 'start'],
                  [220, 325, 'Avanzado', 'goal', 0, 42, 'middle'],
                ].map(([x, y, t, c, tx, ty, anchor]) => (
                  <g key={t} className={`g-node ${c}`} transform={`translate(${x} ${y})`}>
                    {c === 'err' && <circle r="26" className="g-pulse" />}
                    <circle r="22" className="g-node-bg" />
                    <circle r="22" className="g-node-ring" />
                    <text x={tx} y={ty} textAnchor={anchor}>{t}</text>
                  </g>
                ))}
              </svg>
              <div className="graph-legend"><span className="lg-err" /> Vacío detectado <span className="lg-route" /> Ruta más corta</div>
            </div>
          </div>
        </div>
      </section>

      {/* ASÍ FUNCIONA: SHARED ELEMENT TABS + CROSSFADE */}
      <section className="landing-how" id="como-funciona" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <h2 className="section-title-landing reveal">ASÍ FUNCIONA</h2>
        <p className="section-subtitle-landing reveal">Cuatro pasos claros para identificar qué reforzar y dominar cada asignatura.</p>

        {/* Barra de pasos con Shared Element deslizante */}
        <div className="landing-step-tabs reveal">
          {SLIDES.map((s, i) => {
            const active = i === slide;
            const StepIcon = s.Icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlide(i)}
                className={`landing-step-tab ${active ? 'is-active' : ''}`}
              >
                {active && (
                  <motion.span
                    layoutId="landing-step-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="landing-step-pill"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <StepIcon className="w-4 h-4 icon-magnify" />
                  <span>{s.title}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="slider reveal">
          <div className="slider-viewport glass-card">
            <AnimatePresence mode="wait">
              <motion.article
                key={currentSlide.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="slide active"
              >
                <div className="slide-icon icon-magnify">
                  <CurrentSlideIcon className="w-8 h-8" />
                </div>
                <span className="slide-tag">{currentSlide.tag}</span>
                <h3>{currentSlide.title}</h3>
                <p>{currentSlide.text}</p>
                <span className="slide-ghost" aria-hidden="true">{slide + 1}</span>
              </motion.article>
            </AnimatePresence>
          </div>
          <div className="slider-controls">
            <button
              aria-label="Anterior"
              className="inline-flex items-center justify-center"
              onClick={() => setSlide((slide - 1 + SLIDES.length) % SLIDES.length)}
            >
              <ArrowIcon direction="left" />
            </button>
            <div className="slider-dots">
              {SLIDES.map((s, i) => (
                <button key={s.id} className={i === slide ? 'on' : ''} aria-label={s.title} onClick={() => setSlide(i)}>
                  <span style={i === slide && !paused ? { animation: 'fill 5.5s linear forwards' } : i < slide ? { width: '100%' } : undefined} />
                </button>
              ))}
            </div>
            <button
              aria-label="Siguiente"
              className="inline-flex items-center justify-center"
              onClick={() => setSlide((slide + 1) % SLIDES.length)}
            >
              <ArrowIcon direction="right" />
            </button>
          </div>
        </div>
      </section>

      {/* FEATURES EN BENTO GRID + GLASSMORPHISM */}
      <section className="landing-features">
        <h2 className="section-title-landing reveal">HERRAMIENTAS PARA TU APRENDIZAJE</h2>
        <p className="section-subtitle-landing reveal">Diseñadas para estudiantes y docentes que buscan dominio real por tema.</p>
        <div className="bento-features-grid">
          {FEATURES.map((f, i) => {
            const FeatIcon = f.Icon;
            return (
              <div
                className={`feature-card glass-card reveal ${f.span}`}
                key={f.title}
                style={{ '--d': `${i * 0.08}s` }}
                onMouseMove={onCardMove}
              >
                <div className="card-spot" />
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="feature-icon icon-magnify !mb-0">
                    <FeatIcon className="w-7 h-7" />
                  </div>
                  <span className="bento-chip">{f.tag}</span>
                </div>
                <h3 className="feature-title">{f.title}</h3>
                <p>{f.text}</p>
                {f.highlight && (
                  <div className="bento-highlight-pill mt-auto pt-4">
                    <span className="bento-highlight-dot" />
                    <span>{f.highlight}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* EVIDENCIA EN BENTO GRID */}
      <section className="landing-evidence">
        <h2 className="section-title-landing reveal">LO QUE DICE LA INVESTIGACIÓN</h2>
        <p className="section-subtitle-landing reveal">Los principios pedagógicos en los que se basa KMapGraph, con sus fuentes académicas.</p>
        <div className="bento-evidence-grid">
          {EVIDENCE.map((e, i) => (
            <div className={`evidence-card glass-card reveal ${e.span}`} key={i} style={{ '--d': `${i * 0.1}s` }} onMouseMove={onCardMove}>
              <div className="card-spot" />
              <div className={`ev-big text-gradient-${i + 1}`}>{e.big}{e.vs && <small> vs {e.vs}</small>}</div>
              <h3>{e.label}</h3>
              <p>{e.text}</p>
              <cite>{e.src}</cite>
            </div>
          ))}
        </div>
        <p className="evidence-note reveal">
          Nota: Bloom (1984) reportó hasta 2 desviaciones estándar al combinar tutoría individual y aprendizaje por dominio; los metaanálisis posteriores muestran efectos más moderados, pero consistentemente positivos.
        </p>
      </section>

      {/* CTA */}
      <section className="landing-cta">
        <div className="cta-box glass-card reveal">
          <h2 className="section-title-gradient">APROVECHA MEJOR TU TIEMPO DE ESTUDIO.</h2>
          <p>Explora el grafo de tu materia, evalúa tu dominio y refuerza los temas clave.</p>
          <button
            className="btn-primary inline-flex items-center gap-2"
            onClick={() => navigate(user ? '/panel' : '/login')}
          >
            <span>{user ? 'Ir a mi Panel' : 'Crear mi cuenta gratis'}</span>
            <ArrowIcon direction="right" />
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2026 KMapGraph - Plataforma académica de aprendizaje basado en grafos de conocimiento.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
