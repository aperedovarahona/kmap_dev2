/**
 * Llamadas al backend para el control parental.
 * El código parental vive en MySQL (usuarios.codigo_parental): aquí nunca se genera ni se valida.
 */

export class ApiError extends Error {
  constructor(message, code = 'ERROR', extra = {}) {
    super(message);
    this.code = code;
    Object.assign(this, extra);
  }
}

async function post(url, body) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Verifica que el backend esté corriendo (puerto 4000).', 'NETWORK');
  }

  const data = await res.json().catch(() => null);
  // Todas las respuestas del backend traen "ok". Si no, el backend está caído (el proxy responde vacío)
  if (!data || typeof data.ok !== 'boolean') {
    throw new ApiError('El servidor no respondió correctamente. Verifica que el backend y MySQL estén activos.', 'NETWORK');
  }
  if (!data.ok) {
    const msg = data.message || data.error?.message || 'Ocurrió un error en el servidor.';
    throw new ApiError(msg, data.code || 'ERROR', { status: res.status, retryAfter: data.retryAfter, detail: data.detail });
  }
  return data;
}

/** Crea el estudiante en MySQL. Devuelve { user } con user.id y user.parentCode. */
export const registerStudentOnServer = ({ name, sis, email, password }) =>
  post('/api/auth/register/student', { name, sisCode: sis, email, password });

// Copia local del PROPIO código del estudiante, solo para mostrarlo rápido o si el servidor no responde.
// La verdad sigue estando en MySQL: el padre siempre se valida contra el backend.
const CACHE_KEY = 'kmap_my_parent_code';
const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
};
export const getCachedParentCode = (userId) => readCache()[userId] || null;
export const cacheParentCode = (userId, code) => {
  if (!userId || !code) return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...readCache(), [userId]: code }));
  } catch {}
};

/** Código para padres de un estudiante ya existente (el backend lo genera si aún no tenía). */
export async function fetchMyParentCode(user) {
  const data = await post('/api/auth/login', { identifier: user.sis || user.email, password: user.password });
  const code = data.user?.parentCode || null;
  cacheParentCode(user.id, code);
  return code;
}

/** Acceso del padre: SIS + código. Devuelve { student, data } o lanza ApiError (INVALID / RATE_LIMITED). */
export const accessAsParent = (sis, code) => post('/api/parents/access', { sis, code });
