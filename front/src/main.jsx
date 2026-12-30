import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import './index.css';
import './theme.css';

// Limpieza de paletas anteriores: paleta académica única activa
try {
  localStorage.removeItem('kmap_theme');
  document.documentElement.removeAttribute('data-theme');
  if (document.body) document.body.removeAttribute('data-theme');
} catch {
  // noop
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
