import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import BackgroundWatermarks from './components/BackgroundWatermarks.jsx';
import Login from './pages/Login.jsx';
import Profile from './pages/Profile.jsx';
import StudentHome from './pages/StudentHome.jsx';
import StudentSubject from './pages/StudentSubject.jsx';
import StudentTopic from './pages/StudentTopic.jsx';
import Quiz from './pages/Quiz.jsx';
import TeacherHome from './pages/TeacherHome.jsx';
import TeacherSubject from './pages/TeacherSubject.jsx';
import AdminHome from './pages/AdminHome.jsx';
import LandingPage from './pages/LandingPage.jsx';
import StudentSecurityGuard from './components/StudentSecurityGuard.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

const CrossfadeView = ({ viewKey, children }) => (
  <motion.div
    key={viewKey}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    className="w-full min-h-screen"
  >
    {children}
  </motion.div>
);

export default function App() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <>
      <StudentSecurityGuard active={user?.role === 'estudiante'} />

      {/* Gradient Mesh Académico animado de fondo */}
      <div className="academic-mesh-layer" aria-hidden="true" />
      <div className="aurora-top-left" aria-hidden="true" />
      <div className="aurora-bottom-right" aria-hidden="true" />

      {/* Marcas de agua académicas */}
      <BackgroundWatermarks />

      <ErrorBoundary>
        <Routes>
          <Route
            path="/"
            element={
              <CrossfadeView viewKey={`landing-${location.key}`}>
                <LandingPage />
              </CrossfadeView>
            }
          />

          <Route
            path="/login"
            element={
              user ? (
                <Navigate to="/panel" replace />
              ) : (
                <CrossfadeView viewKey={`login-${location.key}`}>
                  <Login />
                </CrossfadeView>
              )
            }
          />

          <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
            <Route
              path="/panel"
              element={
                user?.role === 'estudiante' ? (
                  <StudentHome />
                ) : user?.role === 'docente' ? (
                  <TeacherHome />
                ) : (
                  <AdminHome />
                )
              }
            />

            {user?.role === 'estudiante' && (
              <>
                <Route path="/materia/:id" element={<StudentSubject />} />
                <Route path="/materia/:id/tema/:tid" element={<StudentTopic />} />
                <Route path="/materia/:id/tema/:tid/quiz" element={<Quiz />} />
              </>
            )}

            {user?.role === 'docente' && (
              <Route path="/materia/:id" element={<TeacherSubject />} />
            )}

            <Route path="/perfil" element={<Profile />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </>
  );
}
