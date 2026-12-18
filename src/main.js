/**
 * Punto de entrada principal de C-PRE Voltex (src/main.js — v2 conectada).
 * Secciones numeradas para rastrear fallos de arranque o navegación en Render.
 */

import './styles/voltex.css';
import { voltexAudio } from './core/audioEngine.js';
import {
  loadVoltexSettings,
  applyVoltexSettings,
  renderSettingsPanel,
} from './modules/settingsPanel.js';
import { voltexAi } from './modules/aiEngine.js';
import { renderCommandCenter } from './modules/commandCenter.js';
import { voltexSecurity } from './modules/securityGuard.js';

// 1. Constantes del núcleo
const VOLTEX_META = Object.freeze({
  appName: typeof __VOLTEX_APP_NAME__ !== 'undefined' ? __VOLTEX_APP_NAME__ : 'C-PRE Voltex',
  splashDurationMs:
    typeof __VOLTEX_SPLASH_LOCK_MS__ !== 'undefined' ? __VOLTEX_SPLASH_LOCK_MS__ : 30000,
});

// 2. Referencias del DOM verificadas
function getVoltexElements() {
  return {
    html: document.documentElement,
    canvas: document.getElementById('voltex-space-canvas'),
    splash: document.getElementById('voltex-splash-gate'),
    splashBar: document.getElementById('voltex-splash-bar'),
    splashTimer: document.getElementById('voltex-splash-timer'),
    app: document.getElementById('app'),
    nav: document.getElementById('voltex-nav'),
    mount: document.getElementById('voltex-module-mount'),
  };
}

// 3. Motor espacial 3D en azul oscuro (respeta modo estático fuera de bienvenida)
function startVoltexSpaceBackdrop(canvas, getMode) {
  if (!canvas || !(canvas instanceof HTMLCanvasElement)) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let rafId = 0;
  const startTime = performance.now();

  const stars = Array.from({ length: 110 }, (_, i) => ({
    x: ((i * 73) % 1000) / 1000,
    y: ((i * 137) % 1000) / 1000,
    z: 0.2 + ((i * 29) % 80) / 100,
    radius: 0.8 + (i % 3) * 0.7,
  }));

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const draw = (now) => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const elapsed = (now - startTime) * 0.001;
    const mode = getMode();

    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.42,
      Math.min(w, h) * 0.05,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.85
    );
    grad.addColorStop(0, '#0b1f4d');
    grad.addColorStop(0.55, '#050d24');
    grad.addColorStop(1, '#02050d');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
    ctx.lineWidth = 1;
    const offset = mode === '3d' ? (elapsed * 18) % 48 : 0;
    for (let x = -48 + offset; x < w + 48; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(w * 0.5 + (x - w * 0.5) * 1.18, h);
      ctx.stroke();
    }

    for (const s of stars) {
      const drift = mode === '3d' ? elapsed * 0.025 * s.z : 0;
      const px = ((s.x + drift) % 1) * w;
      const py = ((s.y + drift * 0.4) % 1) * h;
      ctx.fillStyle = `rgba(147, 197, 253, ${0.25 + s.z * 0.55})`;
      ctx.beginPath();
      ctx.arc(px, py, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mode === '3d') {
      rafId = window.requestAnimationFrame(draw);
    }
  };

  resize();
  window.addEventListener('resize', resize);
  draw(startTime);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  };
}

// 4. Bienvenida obligatoria de 30s (siempre 3D)
function runMandatorySplash(elements, durationMs, onComplete) {
  const { html, splash, splashBar, splashTimer, app } = elements;
  const saved = loadVoltexSettings();
  html.dataset.renderMode = '3d';

  if (!splash) {
    onComplete();
    return;
  }

  const startedAt = performance.now();
  splash.dataset.locked = 'true';

  const unlockAudioOnGesture = () => {
    if (saved.musicEnabled && !voltexAudio.isMusicPlaying) {
      voltexAudio.startMusic(saved.track);
    }
  };
  window.addEventListener('pointerdown', unlockAudioOnGesture, { once: true });

  const tick = (now) => {
    const elapsed = now - startedAt;
    const progress = Math.min(elapsed / durationMs, 1);
    const remainingSec = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));

    if (splashBar) splashBar.style.width = `${(progress * 100).toFixed(2)}%`;
    if (splashTimer) splashTimer.textContent = `${remainingSec}s`;

    if (progress < 1) {
      window.requestAnimationFrame(tick);
      return;
    }

    window.removeEventListener('pointerdown', unlockAudioOnGesture);
    splash.dataset.locked = 'false';
    splash.hidden = true;
    applyVoltexSettings(saved);
    voltexAudio.playSfx('unlock');

    if (app) app.hidden = false;
    onComplete();
  };

  window.requestAnimationFrame(tick);
}

// 5. Enrutador modular del centro de mando
function createModuleRouter(elements) {
  const { nav, mount } = elements;
  if (!nav || !mount) return () => {};

  const openModule = (moduleName) => {
    const safeName = voltexSecurity.sanitizeText(moduleName || 'command', 32);
    mount.dataset.activeModule = safeName;

    nav.querySelectorAll('[data-module]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.module === safeName);
    });

    if (safeName === 'command') {
      renderCommandCenter(mount, openModule);
    } else if (safeName === 'settings') {
      renderSettingsPanel(mount);
    } else if (safeName === 'ai') {
      voltexAi.renderConsole(mount);
    } else if (safeName === 'security') {
      voltexSecurity.renderSecurityView(mount);
    } else {
      mount.innerHTML = `
        <section class="voltex-module-card">
          <h2>Módulo ${safeName.toUpperCase()}</h2>
          <p>Listo para integrar lógica operativa de ${VOLTEX_META.appName}.</p>
        </section>
      `;
    }

    voltexSecurity.record('info', 'main.js', `Módulo activo: ${safeName}`);
  };

  nav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-module]');
    if (!button) return;
    voltexAudio.playSfx('click');
    openModule(button.dataset.module || 'command');
  });

  return openModule;
}

// 6. Arranque controlado
function bootVoltex() {
  voltexSecurity.installGlobalListeners();

  try {
    const elements = getVoltexElements();
    const initialSettings = loadVoltexSettings();
    applyVoltexSettings({ ...initialSettings, renderMode: '3d' });
    voltexSecurity.auditDomIntegrity();

    const stopBackdrop = startVoltexSpaceBackdrop(elements.canvas, () => {
      const locked = elements.splash && elements.splash.dataset.locked === 'true';
      return locked ? '3d' : elements.html.dataset.renderMode || '3d';
    });

    const openModule = createModuleRouter(elements);

    runMandatorySplash(elements, VOLTEX_META.splashDurationMs, () => {
      openModule('command');
    });

    window.addEventListener('beforeunload', stopBackdrop, { once: true });
  } catch (error) {
    voltexSecurity.record('error', 'src/main.js', error?.message || String(error));
    console.error('[C-PRE Voltex][src/main.js] Error en arranque:', error);
  }
}

document.addEventListener('DOMContentLoaded', bootVoltex, { once: true });
