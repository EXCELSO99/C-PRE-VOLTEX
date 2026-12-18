/**
 * C-PRE Voltex — Motor de asistencia y comandos IA (src/modules/aiEngine.js)
 * Secciones numeradas para depurar respuestas, acciones y errores en logs.
 */

import { applyAiSettingCommand, loadVoltexSettings } from './settingsPanel.js';
import { voltexAudio } from '../core/audioEngine.js';

const AI_HISTORY_LIMIT = 40;

class VoltexAiEngine {
  constructor() {
    this.history = [];
    this.systemContext = {
      platform: 'C-PRE Voltex',
      mode: 'command-center',
      splashLockSeconds: 30,
    };
  }

  // 1. Registra mensajes en el historial acotado
  pushHistory(role, text, meta = {}) {
    this.history.push({
      id: `${Date.now()}-${this.history.length + 1}`,
      role,
      text,
      meta,
      timestamp: new Date().toISOString(),
    });

    if (this.history.length > AI_HISTORY_LIMIT) {
      this.history.splice(0, this.history.length - AI_HISTORY_LIMIT);
    }
  }

  // 2. Evalúa si el texto pide cambiar ajustes visuales, audio o marco
  detectSettingIntent(prompt) {
    const q = String(prompt || '').toLowerCase();
    const triggers = [
      'estatico',
      'estático',
      '3d',
      'tema',
      'cobalto',
      'indigo',
      'índigo',
      'abisal',
      'musica',
      'música',
      'silencio',
      'cine',
      'franjas',
      'pantalla completa',
      'ajustes',
    ];
    return triggers.some((word) => q.includes(word));
  }

  // 3. Ejecuta una consulta o comando local con soporte de diagnóstico
  async ask(prompt) {
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      return {
        ok: false,
        reply: 'Escribe una instrucción o consulta para C-PRE Voltex.',
        appliedSettings: null,
      };
    }

    this.pushHistory('user', cleanPrompt);

    try {
      let appliedSettings = null;
      let reply = '';

      if (this.detectSettingIntent(cleanPrompt)) {
        const current = loadVoltexSettings();
        appliedSettings = applyAiSettingCommand(cleanPrompt, current);
        voltexAudio.playSfx('unlock');
        reply = `Ajustes actualizados por IA: tema ${appliedSettings.theme}, modo ${appliedSettings.renderMode.toUpperCase()}, marco ${appliedSettings.frameWidth} x ${appliedSettings.frameHeight}.`;
      } else if (cleanPrompt.toLowerCase().includes('render') || cleanPrompt.toLowerCase().includes('log')) {
        reply =
          'Para aislar fallos en Render: 1) revisa package.json y vite.config.js, 2) valida rutas en src/main.js y src/styles/voltex.css, 3) comprueba audioEngine.js, settingsPanel.js y aiEngine.js.';
      } else if (cleanPrompt.toLowerCase().includes('bienvenida') || cleanPrompt.toLowerCase().includes('30')) {
        reply =
          'La bienvenida de C-PRE Voltex mantiene 30 segundos obligatorios en 3D con música activa antes de habilitar el centro de mando.';
      } else {
        reply = `Comando registrado en C-PRE Voltex ("${cleanPrompt}"). Puedes pedir cambios de tema, modo 3D/estático, franjas negras o revisión de logs.`;
      }

      this.pushHistory('assistant', reply, { hasSettingsUpdate: Boolean(appliedSettings) });

      return {
        ok: true,
        reply,
        appliedSettings,
      };
    } catch (error) {
      const errorMsg = `[aiEngine.js] Error procesando comando: ${error?.message || error}`;
      this.pushHistory('error', errorMsg);
      return {
        ok: false,
        reply: errorMsg,
        appliedSettings: null,
      };
    }
  }

  // 4. Renderiza una consola compacta de IA dentro de #voltex-module-mount
  renderConsole(container) {
    if (!container) return;

    container.innerHTML = `
      <section class="voltex-module-card" aria-label="Asistente IA de C-PRE Voltex">
        <h2>Núcleo IA Voltex</h2>
        <p>Ejecuta comandos de operación, diagnóstico de logs o ajustes visuales.</p>
        <div class="voltex-ai-bar">
          <input id="voltex-ai-input" type="text" placeholder="Ej: activa modo estático, pon formato cine, revisa logs..." />
          <button type="button" id="voltex-ai-send" class="voltex-nav-btn is-active">Enviar</button>
        </div>
        <div id="voltex-ai-log" class="voltex-ai-log" aria-live="polite"></div>
      </section>
    `;

    const input = container.querySelector('#voltex-ai-input');
    const button = container.querySelector('#voltex-ai-send');
    const logEl = container.querySelector('#voltex-ai-log');

    const paintHistory = () => {
      logEl.innerHTML = this.history
        .slice(-10)
        .map(
          (item) =>
            `<div class="voltex-ai-entry voltex-ai-${item.role}"><strong>${item.role}:</strong> ${item.text}</div>`
        )
        .join('');
    };

    const submit = async () => {
      const value = input.value;
      input.value = '';
      const result = await this.ask(value);
      paintHistory();
      if (!result.ok) {
        voltexAudio.playSfx('alert');
      }
    };

    button.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });

    paintHistory();
  }
}

export const voltexAi = new VoltexAiEngine();
