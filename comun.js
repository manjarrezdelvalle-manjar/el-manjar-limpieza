// Código compartido entre la app de empleados y el panel de supervisores.
import {
  initializeApp, getAuth, initializeFirestore,
  initializeAppCheck, ReCaptchaV3Provider, ReCaptchaEnterpriseProvider
} from './firebase.js';
import { firebaseConfig, appCheck } from './config.js';

// ---------------------------------------------------------------------
//  Firebase
// ---------------------------------------------------------------------
export function iniciarFirebase() {
  if (!firebaseConfig.projectId || firebaseConfig.projectId === 'PENDIENTE') {
    throw new Error('Falta la configuración de Firebase en config.js');
  }
  const app = initializeApp(firebaseConfig);
  if (appCheck.clave) {
    const Proveedor = appCheck.proveedor === 'v3' ? ReCaptchaV3Provider : ReCaptchaEnterpriseProvider;
    initializeAppCheck(app, { provider: new Proveedor(appCheck.clave), isTokenAutoRefreshEnabled: true });
  }
  const auth = getAuth(app);
  const db = initializeFirestore(app, {});
  return { app, auth, db, projectId: firebaseConfig.projectId };
}

// ---------------------------------------------------------------------
//  Calendario — Guadalajara (UTC-6 fijo, sin horario de verano).
//  DEBE coincidir con firestore.rules.
//  Semana 0 = miércoles 1 ene 2025 00:00 Guadalajara.
//  Cada semana: miércoles 00:00 → martes 23:59. Límite: viernes 21:00.
// ---------------------------------------------------------------------
export const REF_MS = 1735711200000;           // 2025-01-01T06:00:00Z
export const SEMANA_MS = 7 * 24 * 3600 * 1000;  // 604 800 000
export const LIMITE_MS = (2 * 24 + 21) * 3600 * 1000; // miércoles 00:00 + 69 h = viernes 21:00
export const VIDA_FOTOS_MS = 7 * 24 * 3600 * 1000;
export const ZONA = 'America/Mexico_City';     // misma hora que Guadalajara

export const semanaDe = (ms) => Math.floor((ms - REF_MS) / SEMANA_MS);
export const inicioSemana = (n) => REF_MS + n * SEMANA_MS;
export const limiteSemana = (n) => inicioSemana(n) + LIMITE_MS;
export const fueATiempo = (ms, n) => ms <= limiteSemana(n);

// Diferencia entre el reloj del teléfono y el del servidor web.
// (La puntualidad oficial la decide el servidor de Firebase; esto solo
//  sirve para mostrar la semana correcta aunque el teléfono esté mal de hora.)
let desfase = 0;
export async function sincronizarHora() {
  try {
    const t0 = Date.now();
    const r = await fetch(location.href.split('#')[0], { method: 'HEAD', cache: 'no-store' });
    const t1 = Date.now();
    const fecha = r.headers.get('date');
    if (fecha) {
      const servidor = new Date(fecha).getTime() + 500; // el encabezado redondea a segundos
      const d = servidor - (t0 + t1) / 2;
      if (Math.abs(d) > 5000) desfase = d;            // solo corregir diferencias notorias
    }
  } catch (_) { /* sin red: usar reloj local */ }
}
export const ahora = () => Date.now() + desfase;

// ---------------------------------------------------------------------
//  Formato de fechas
// ---------------------------------------------------------------------
const fmt = (opciones) => new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, ...opciones });
const fFechaHora = fmt({ weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const fDia = fmt({ weekday: 'long', day: 'numeric', month: 'short' });
const fCorto = fmt({ day: 'numeric', month: 'short' });

export const fechaHora = (ms) => fFechaHora.format(new Date(ms));
export const dia = (ms) => fDia.format(new Date(ms));
export function rangoSemana(n) {
  const ini = inicioSemana(n);
  return `${fCorto.format(new Date(ini))} – ${fCorto.format(new Date(ini + SEMANA_MS - 1))}`;
}
export const msDe = (ts) => (ts && typeof ts.toMillis === 'function') ? ts.toMillis() : null;

// ---------------------------------------------------------------------
//  Fotos: reducir en el teléfono antes de enviar
//  Máximo 290 000 bytes por foto (las reglas aceptan hasta 300 000).
// ---------------------------------------------------------------------
export const MAX_BYTES_FOTO = 290000;
export const MAX_FOTOS = 3;

function cargarImagen(archivo) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la foto')); };
    img.src = url;
  });
}
function aBlob(canvas, calidad) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', calidad));
}
export async function reducirFoto(archivo) {
  const img = await cargarImagen(archivo);
  for (const lado of [1280, 1024, 800, 640]) {
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * escala);
    const h = Math.round(img.naturalHeight * escala);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    for (const calidad of [0.72, 0.6, 0.5, 0.4]) {
      const blob = await aBlob(canvas, calidad);
      if (blob && blob.size <= MAX_BYTES_FOTO) {
        return { bytes: new Uint8Array(await blob.arrayBuffer()), blob };
      }
    }
  }
  throw new Error('La foto es demasiado pesada. Intenta de nuevo.');
}

// ---------------------------------------------------------------------
//  Interfaz
// ---------------------------------------------------------------------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export function escapar(t) {
  return String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let temporizadorAviso;
export function aviso(texto, tipo = 'ok') {
  let el = document.getElementById('aviso');
  if (!el) { el = document.createElement('div'); el.id = 'aviso'; document.body.appendChild(el); }
  el.textContent = texto;
  el.className = `aviso ${tipo} visible`;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => el.classList.remove('visible'), tipo === 'error' ? 6000 : 3000);
}
export function mensajeError(e) {
  const c = e && e.code ? e.code : '';
  if (c.includes('permission-denied')) return 'No tienes permiso para esta acción.';
  if (c.includes('unavailable') || c.includes('network')) return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
  if (c.includes('popup-closed')) return 'Se cerró la ventana de Google.';
  if (c.includes('popup-blocked')) return 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes.';
  if (c.includes('unauthorized-domain')) return 'Este sitio aún no está autorizado en Firebase.';
  if (c.includes('admin-restricted-operation') || c.includes('operation-not-allowed')) return 'El acceso anónimo no está activado en Firebase.';
  return (e && e.message) ? e.message : 'Ocurrió un error.';
}
export function tipoTelefono(agente = '') {
  if (/iPhone/.test(agente)) return 'iPhone';
  if (/iPad/.test(agente)) return 'iPad';
  const m = agente.match(/Android[^;]*;\s*([^;)]+)/);
  if (m) return `Android (${m[1].trim()})`;
  if (/Android/.test(agente)) return 'Android';
  return 'Otro dispositivo';
}
