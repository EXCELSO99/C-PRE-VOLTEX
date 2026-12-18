/**
 * Punto de entrada principal de C-PRE Voltex.
 * Organizado por secciones para ubicar fallos de arranque al instante.
 */

// 1. Estado global y valores por defecto (todo oscuro + azul 3D)
const VOLTEX_STATE = Object.freeze({
  appName: typeof __VOLTEX_APP_NAME__ !== 'undefined' ? __VOLTEX_APP_NAME__ : 'C-PRE Voltex',
  splashDurationMs:
    typeof __VOLTEX_SPLASH_LOCK_MS__ !== 'undefined' ? __VOLTEX_SPLASH_LOCK_MS__ : 30000,
  renderMode: '3d', // '3d' | 'static' (la bienvenida siempre fuerza '3d')
  themePalette: 'voltex-abyss',
  audio: {
    soundEnabled: true,
    musicEnabled: true,
    track: 'voltex-orbital-pulse',
  },
  viewport: {
    width: '100vw',
    height: '100vh',
    letterboxColor: '#000000',
  },
});

// 2. Referencias del DOM verificadas de forma segura
function getVoltexElements() {
  return {
    html: document.documentElement,
    stage: document.getElementById('voltex-letterbox-stage'),
    frame: document.getElementById('voltex-viewport-frame'),
    canvas: document.getElementById('voltex-space-canvas'),
    splash: document.getElementById('voltex-splash-gate'),
    splashBar: document.getElementById('voltex-splash-bar'),
    splashTimer: document.getElementById('voltex-splash-timer'),
    app: document.getElementById('app'),
    modeBadge: document.getElementById('voltex-mode-badge'),
    nav: document.getElementById('voltex-nav'),
    mount: document.getElementById('voltex-module-mount'),
  };
}

// 3. Aplicación de variables CSS de color, modo y marco (con franjas negras)
function applyVoltexViewportAndTheme(elements, config = VOLTEX_STATE) {
  const { html, frame, modeBadge } = elements;

  // La bienvenida siempre mantiene 3D; el modo de trabajo respeta config.renderMode
  const activeMode = config.renderMode === 'static' ? 'static' : '3d';
  html.dataset.renderMode = activeMode;
  html.dataset.theme = config.themePalette;

  if (frame) {
    frame.style.setProperty('--voltex-frame-width', config.viewport.width);
    frame.style.setProperty('--voltex-frame-height', config.viewport.height);
    frame.style.setProperty('--voltex-letterbox-color', config.viewport.letterboxColor);
  }

  if (modeBadge) {
    modeBadge.textContent = activeMode === '3d' ? '3D ACTIVO' : 'ESTÁTICO';
  }
}

// 4. Motor espacial 3D base en azul oscuro (sin dependencias externas obligatorias)
function startVoltexSpaceBackdrop(canvas, getMode) {
  if (!canvas || !(canvas instanceof HTMLCanvasElement)) {
    return () => {};
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return () => {};
  }

  let animationFrameId = 0;
  let startTime = performance.now();

  const stars = Array.from({ length: 110 }, (_, index) => ({
    x: ((index * 73) % 1000) / 1000,
    y: ((index * 137) % 1000) / 1000,
    z: 0.2 + ((index * 29) % 80) / 100,
    radius: 0.8 + (index % 3) * 0.7,
  }));

  const resizeCanvas = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const renderFrame = (now) => {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const elapsed = (now - startTime) * 0.001;
    const mode = getMode();

    // Gradiente espacial en azul oscuro profundo
    const gradient = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      Math.min(width, height) * 0.05,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.85
    );
    gradient.addColorStop(0, '#0b1f4d');
    gradient.addColorStop(0.55, '#050d24');
    gradient.addColorStop(1, '#02050d');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Malla / profundidad 3D
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
    ctx.lineWidth = 1;
    const offset = mode === '3d' ? (elapsed * 18) % 48 : 0;
    for (let x = -48 + offset; x < width + 48; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(width * 0.5 + (x - width * 0.5) * 1.18, height);
      ctx.stroke();
    }

    // Partículas en paralaje
    for (const star of stars) {
      const drift = mode === '3d' ? elapsed * 0.025 * star.z : 0;
      const px = ((star.x + drift) % 1) * width;
      const py = ((star.y + drift * 0.4) % 1) * height;
      ctx.fillStyle = `rgba(147, 197, 253, ${0.25 + star.z * 0.55})`;
      ctx.beginPath();
      ctx.arc(px, py, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mode === '3d') {
      animationFrameId = window.requestAnimationFrame(renderFrame);
    }
  };

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  renderFrame(startTime);

  return () => {
    window.cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', resizeCanvas);
  };
}

// 5. Bienvenida obligatoria e ininterrumpida de 30 segundos (siempre en 3D)
function runMandatorySplash(elements, durationMs, onComplete) {
  const { html, splash, splashBar, splashTimer, app } = elements;
  const previousMode = html.dataset.renderMode || '3d';
  html.dataset.renderMode = '3d';

  if (!splash) {
    onComplete();
    return;
  }

  const startedAt = performance.now();
  splash.dataset.locked = 'true';

  const tick = (now) => {
    const elapsed = now - startedAt;
    const progress = Math.min(elapsed / durationMs, 1);
    const remainingSec = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));

    if (splashBar) {
      splashBar.style.width = `${(progress * 100).toFixed(2)}%`;
    }
    if (splashTimer) {
      splashTimer.textContent = `${remainingSec}s`;
    }

    if (progress < 1) {
      window.requestAnimationFrame(tick);
      return;
    }

    splash.dataset.locked = 'false';
    splash.hidden = true;
    html.dataset.renderMode = previousMode;

    if (app) {
      app.hidden = false;
    }

    onComplete();
  };

  window.requestAnimationFrame(tick);
}

// 6. Navegación básica entre módulos del centro de mando
function bindModuleNavigation(elements) {
  const { nav, mount } = elements;
  if (!nav || !mount) return;

  const renderPlaceholder = (moduleName) => {
    mount.dataset.activeModule = moduleName;
    mount.innerHTML = `<div class="voltex-module-card">Módulo <strong>${moduleName}</strong> listo para conectar.</div>`;
  };

  nav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-module]');
    if (!button) return;

    nav.querySelectorAll('[data-module]').forEach((btn) => btn.classList.remove('is-active'));
    button.classList.add('is-active');
    renderPlaceholder(button.dataset.module || 'command');
  });

  renderPlaceholder('command');
}

// 7. Arranque controlado con captura de errores
function bootVoltex() {
  try {
    const elements = getVoltexElements();
    applyVoltexViewportAndTheme(elements, VOLTEX_STATE);

    const stopBackdrop = startVoltexSpaceBackdrop(elements.canvas, () => {
      const isSplashLocked = elements.splash && elements.splash.dataset.locked === 'true';
      return isSplashLocked ? '3d' : elements.html.dataset.renderMode || '3d';
    });

    runMandatorySplash(elements, VOLTEX_STATE.splashDurationMs, () => {
      bindModuleNavigation(elements);
    });

    window.addEventListener('beforeunload', stopBackdrop, { once: true });
  } catch (error) {
    console.error('[C-PRE Voltex][src/main.js] Error en arranque:', error);
  }
}

document.addEventListener('DOMContentLoaded', bootVoltex, { once: true });
