/**
 * C-PRE Voltex — Módulo de Ajustes en tiempo real (src/modules/settingsPanel.js)
 * Secciones numeradas para rastrear eventos o errores de estado en consola.
 */

import { voltexAudio } from '../core/audioEngine.js';

const STORAGE_KEY = 'cpre_voltex_settings_v1';

const DEFAULT_SETTINGS = Object.freeze({
  theme: 'voltex-abyss',
  renderMode: '3d', // '3d' | 'static'
  frameWidth: '100vw',
  frameHeight: '100vh',
  letterboxColor: '#000000',
  soundEnabled: true,
  musicEnabled: true,
  track: 'voltex-orbital-pulse',
  masterVolume: 0.7,
  musicVolume: 0.35,
});

// 1. Carga y persistencia local de ajustes
export function loadVoltexSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveVoltexSettings(nextSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
  } catch {
    // Ignora fallos de cuota o modo privado
  }
}

// 2. Aplica ajustes al DOM y al motor de audio
export function applyVoltexSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  const root = document.documentElement;
  const frame = document.getElementById('voltex-viewport-frame');
  const badge = document.getElementById('voltex-mode-badge');
  const splash = document.getElementById('voltex-splash-gate');
  const splashLocked = splash && splash.dataset.locked === 'true';

  root.dataset.theme = merged.theme;
  root.dataset.renderMode = splashLocked ? '3d' : merged.renderMode;

  if (frame) {
    frame.style.setProperty('--voltex-frame-width', merged.frameWidth);
    frame.style.setProperty('--voltex-frame-height', merged.frameHeight);
    frame.style.setProperty('--voltex-letterbox-color', merged.letterboxColor);
  }

  document.documentElement.style.setProperty('--voltex-letterbox-color', merged.letterboxColor);

  if (badge) {
    const effective = splashLocked ? '3d' : merged.renderMode;
    badge.textContent = effective === '3d' ? '3D ACTIVO' : 'ESTÁTICO';
  }

  voltexAudio.updateConfig({
    soundEnabled: merged.soundEnabled,
    musicEnabled: merged.musicEnabled,
    track: merged.track,
    masterVolume: Number(merged.masterVolume),
    musicVolume: Number(merged.musicVolume),
  });

  saveVoltexSettings(merged);
  return merged;
}

// 3. Intérprete simple de ajustes asistidos por IA (comandos locales)
export function applyAiSettingCommand(commandText, currentSettings) {
  const text = String(commandText || '').toLowerCase();
  const next = { ...currentSettings };

  if (text.includes('estatico') || text.includes('estático') || text.includes('ahorro')) {
    next.renderMode = 'static';
  } else if (text.includes('3d') || text.includes('espacial')) {
    next.renderMode = '3d';
  }

  if (text.includes('cobalto') || text.includes('cobalt')) next.theme = 'cobalt-nova';
  if (text.includes('indigo') || text.includes('índigo')) next.theme = 'midnight-indigo';
  if (text.includes('abisal') || text.includes('abyss')) next.theme = 'voltex-abyss';

  if (text.includes('silencio') || text.includes('sin musica') || text.includes('sin música')) {
    next.musicEnabled = false;
  } else if (text.includes('musica') || text.includes('música')) {
    next.musicEnabled = true;
  }

  if (text.includes('cine') || text.includes('franjas') || text.includes('16:9')) {
    next.frameWidth = 'min(100vw, 1280px)';
    next.frameHeight = 'min(82vh, 720px)';
    next.letterboxColor = '#000000';
  } else if (text.includes('pantalla completa') || text.includes('full')) {
    next.frameWidth = '100vw';
    next.frameHeight = '100vh';
  }

  return applyVoltexSettings(next);
}

// 4. Renderizado del panel dentro de #voltex-module-mount
export function renderSettingsPanel(container) {
  if (!container) return;
  let state = applyVoltexSettings(loadVoltexSettings());
  const tracks = voltexAudio.getTracks();

  container.innerHTML = `
    <section class="voltex-module-card" aria-label="Ajustes de C-PRE Voltex">
      <h2>Ajustes del Sistema</h2>
      <p>La bienvenida de 30s siempre se ejecuta en 3D; aquí controlas el espacio de trabajo.</p>

      <div class="voltex-settings-grid">
        <label>
          Paleta de color
          <select id="voltex-set-theme">
            <option value="voltex-abyss">Voltex Abyss (Azul oscuro)</option>
            <option value="cobalt-nova">Cobalt Nova</option>
            <option value="midnight-indigo">Midnight Indigo</option>
          </select>
        </label>

        <label>
          Modo visual
          <select id="voltex-set-mode">
            <option value="3d">3D activo</option>
            <option value="static">Estático (sin movimiento)</option>
          </select>
        </label>

        <label>
          Ancho del marco (px, %, vw)
          <input id="voltex-set-width" type="text" />
        </label>

        <label>
          Alto del marco (px, %, vh)
          <input id="voltex-set-height" type="text" />
        </label>

        <label>
          Color de franjas negras
          <input id="voltex-set-letterbox" type="color" />
        </label>

        <label>
          Pista musical
          <select id="voltex-set-track">
            ${tracks.map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}
          </select>
        </label>

        <label>
          Volumen general
          <input id="voltex-set-master" type="range" min="0" max="1" step="0.05" />
        </label>

        <label>
          Volumen música
          <input id="voltex-set-music-vol" type="range" min="0" max="1" step="0.05" />
        </label>
      </div>

      <div class="voltex-settings-toggles">
        <label><input id="voltex-set-sound" type="checkbox" /> Sonidos / SFX</label>
        <label><input id="voltex-set-music" type="checkbox" /> Música ambiental</label>
        <button type="button" id="voltex-set-reset" class="voltex-nav-btn">Restaurar</button>
      </div>

      <div class="voltex-ai-bar">
        <input id="voltex-ai-cmd" type="text" placeholder="Ej: modo estático, tema cobalto, formato cine..." />
        <button type="button" id="voltex-ai-apply" class="voltex-nav-btn is-active">Aplicar con IA</button>
      </div>
    </section>
  `;

  const $ = (id) => container.querySelector(`#${id}`);
  const syncInputs = () => {
    $('#voltex-set-theme').value = state.theme;
    $('#voltex-set-mode').value = state.renderMode;
    $('#voltex-set-width').value = state.frameWidth;
    $('#voltex-set-height').value = state.frameHeight;
    $('#voltex-set-letterbox').value = state.letterboxColor;
    $('#voltex-set-track').value = state.track;
    $('#voltex-set-master').value = String(state.masterVolume);
    $('#voltex-set-music-vol').value = String(state.musicVolume);
    $('#voltex-set-sound').checked = Boolean(state.soundEnabled);
    $('#voltex-set-music').checked = Boolean(state.musicEnabled);
  };

  const commit = (patch) => {
    state = applyVoltexSettings({ ...state, ...patch });
    voltexAudio.playSfx('click');
    syncInputs();
  };

  syncInputs();

  $('#voltex-set-theme').addEventListener('change', (e) => commit({ theme: e.target.value }));
  $('#voltex-set-mode').addEventListener('change', (e) => commit({ renderMode: e.target.value }));
  $('#voltex-set-width').addEventListener('change', (e) => commit({ frameWidth: e.target.value.trim() || '100vw' }));
  $('#voltex-set-height').addEventListener('change', (e) => commit({ frameHeight: e.target.value.trim() || '100vh' }));
  $('#voltex-set-letterbox').addEventListener('input', (e) => commit({ letterboxColor: e.target.value }));
  $('#voltex-set-track').addEventListener('change', (e) => commit({ track: e.target.value }));
  $('#voltex-set-master').addEventListener('input', (e) => commit({ masterVolume: Number(e.target.value) }));
  $('#voltex-set-music-vol').addEventListener('input', (e) => commit({ musicVolume: Number(e.target.value) }));
  $('#voltex-set-sound').addEventListener('change', (e) => commit({ soundEnabled: e.target.checked }));
  $('#voltex-set-music').addEventListener('change', (e) => commit({ musicEnabled: e.target.checked }));

  $('#voltex-set-reset').addEventListener('click', () => {
    state = applyVoltexSettings({ ...DEFAULT_SETTINGS });
    voltexAudio.playSfx('alert');
    syncInputs();
  });

  $('#voltex-ai-apply').addEventListener('click', () => {
    const cmd = $('#voltex-ai-cmd').value;
    state = applyAiSettingCommand(cmd, state);
    voltexAudio.playSfx('unlock');
    syncInputs();
  });
}
