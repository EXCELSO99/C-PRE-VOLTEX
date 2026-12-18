/**
 * C-PRE Voltex — Centro de Mando Operativo (src/modules/commandCenter.js)
 * Secciones numeradas para aislar errores de estado o renderizado en Render.
 */

import { loadVoltexSettings } from './settingsPanel.js';
import { voltexAudio } from '../core/audioEngine.js';

// 1. Catálogo de módulos del ecosistema C-PRE Voltex
const VOLTEX_MODULES = Object.freeze([
  { id: 'command', name: 'Centro de Mando', status: 'ACTIVO', layer: 'Núcleo 3D' },
  { id: 'commerce', name: 'Comercio Global', status: 'LISTO', layer: 'Operación' },
  { id: 'marketing', name: 'Marketing & Campañas', status: 'LISTO', layer: 'Difusión' },
  { id: 'ai', name: 'Núcleo IA Voltex', status: 'ENLACE', layer: 'Asistencia' },
  { id: 'security', name: 'Seguridad & Logs', status: 'VIGILANCIA', layer: 'Protección' },
  { id: 'search', name: 'Buscador Operativo', status: 'LISTO', layer: 'Consulta' },
  { id: 'settings', name: 'Ajustes del Sistema', status: 'SINC', layer: 'Control' },
]);

// 2. Recolecta telemetría segura del entorno actual
export function collectVoltexTelemetry() {
  const settings = loadVoltexSettings();
  const root = document.documentElement;
  const splash = document.getElementById('voltex-splash-gate');

  return {
    theme: root.dataset.theme || settings.theme,
    renderMode: root.dataset.renderMode || settings.renderMode,
    splashLocked: Boolean(splash && splash.dataset.locked === 'true'),
    frameSize: `${settings.frameWidth} × ${settings.frameHeight}`,
    letterboxColor: settings.letterboxColor,
    audioPlaying: voltexAudio.isMusicPlaying,
    track: settings.track,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
  };
}

// 3. Renderiza el panel de mando y permite saltar a cualquier módulo
export function renderCommandCenter(container, onNavigateModule) {
  if (!container) return;

  const telemetry = collectVoltexTelemetry();

  container.innerHTML = `
    <section class="voltex-module-card" aria-label="Centro de Mando C-PRE Voltex">
      <header class="voltex-cmd-header">
        <div>
          <h2>Centro de Mando — C-PRE Voltex</h2>
          <p>Estado en tiempo real del núcleo 3D, audio generativo y arquitectura modular.</p>
        </div>
        <button type="button" id="voltex-cmd-ping" class="voltex-nav-btn is-active">
          Probar audio
        </button>
      </header>

      <div class="voltex-cmd-metrics">
        <div class="voltex-metric-box">
          <span>Modo visual</span>
          <strong>${telemetry.renderMode.toUpperCase()}</strong>
        </div>
        <div class="voltex-metric-box">
          <span>Paleta</span>
          <strong>${telemetry.theme}</strong>
        </div>
        <div class="voltex-metric-box">
          <span>Marco / Letterbox</span>
          <strong>${telemetry.frameSize}</strong>
        </div>
        <div class="voltex-metric-box">
          <span>Resolución</span>
          <strong>${telemetry.viewport}</strong>
        </div>
      </div>

      <div class="voltex-cmd-grid">
        ${VOLTEX_MODULES.map(
          (mod) => `
            <article class="voltex-cmd-tile" data-module-tile="${mod.id}">
              <div class="voltex-cmd-tile-top">
                <strong>${mod.name}</strong>
                <span class="voltex-mode-badge">${mod.status}</span>
              </div>
              <small>Capa: ${mod.layer}</small>
              <button type="button" class="voltex-nav-btn" data-open-module="${mod.id}">
                Abrir módulo
              </button>
            </article>
          `
        ).join('')}
      </div>
    </section>
  `;

  const pingBtn = container.querySelector('#voltex-cmd-ping');
  if (pingBtn) {
    pingBtn.addEventListener('click', () => {
      voltexAudio.playSfx('unlock');
      if (!voltexAudio.isMusicPlaying) {
        voltexAudio.startMusic(telemetry.track);
      }
    });
  }

  container.querySelectorAll('[data-open-module]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetModule = btn.dataset.openModule;
      voltexAudio.playSfx('click');
      if (typeof onNavigateModule === 'function') {
        onNavigateModule(targetModule);
      }
    });
  });
}
