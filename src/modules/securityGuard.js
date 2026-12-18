/**
 * C-PRE Voltex — Vigilancia, logs y diagnóstico (src/modules/securityGuard.js)
 * Secciones numeradas para aislar fallos de seguridad, eventos o compilación.
 */

const LOG_CAP = 80;

class VoltexSecurityGuard {
  constructor() {
    this.events = [];
    this.installed = false;
  }

  // 1. Registra un evento con nivel ('info' | 'warn' | 'error')
  record(level, source, message, details = '') {
    this.events.push({
      id: `${Date.now()}-${this.events.length + 1}`,
      level,
      source,
      message: String(message || ''),
      details: String(details || ''),
      at: new Date().toISOString(),
    });

    if (this.events.length > LOG_CAP) {
      this.events.splice(0, this.events.length - LOG_CAP);
    }
  }

  // 2. Captura errores globales del navegador para facilitar el cruce con logs de Render
  installGlobalListeners() {
    if (this.installed || typeof window === 'undefined') return;
    this.installed = true;

    window.addEventListener('error', (event) => {
      this.record(
        'error',
        event.filename || 'window.onerror',
        event.message || 'Error de ejecución',
        `Línea ${event.lineno || 0}:${event.colno || 0}`
      );
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason?.message || event.reason || 'Promesa rechazada';
      this.record('error', 'promise', String(reason), 'unhandledrejection');
    });

    this.record('info', 'securityGuard.js', 'Vigilancia de logs activa en C-PRE Voltex');
  }

  // 3. Sanitización básica de texto para entradas de usuario o búsqueda
  sanitizeText(value, maxLen = 200) {
    return String(value || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  // 4. Verifica que los nodos críticos del DOM existan antes de montar vistas
  auditDomIntegrity() {
    const requiredIds = [
      'voltex-letterbox-stage',
      'voltex-viewport-frame',
      'voltex-space-canvas',
      'voltex-splash-gate',
      'app',
      'voltex-module-mount',
    ];

    const missing = requiredIds.filter((id) => !document.getElementById(id));
    if (missing.length > 0) {
      this.record('warn', 'auditDomIntegrity', `Nodos faltantes: ${missing.join(', ')}`);
    }
    return { ok: missing.length === 0, missing };
  }

  // 5. Renderiza el visor de seguridad y logs dentro de #voltex-module-mount
  renderSecurityView(container) {
    if (!container) return;
    const audit = this.auditDomIntegrity();

    container.innerHTML = `
      <section class="voltex-module-card" aria-label="Seguridad y Logs de C-PRE Voltex">
        <header class="voltex-cmd-header">
          <div>
            <h2>Seguridad & Diagnóstico de Logs</h2>
            <p>Auditoría DOM: <strong>${audit.ok ? 'OK' : 'FALTAN NODOS'}</strong></p>
          </div>
          <button type="button" id="voltex-sec-clear" class="voltex-nav-btn">Limpiar logs</button>
        </header>

        <div id="voltex-sec-list" class="voltex-ai-log" aria-live="polite"></div>
      </section>
    `;

    const listEl = container.querySelector('#voltex-sec-list');
    const clearBtn = container.querySelector('#voltex-sec-clear');

    const paint = () => {
      if (!this.events.length) {
        listEl.innerHTML = '<div class="voltex-ai-entry">Sin eventos registrados.</div>';
        return;
      }
      listEl.innerHTML = this.events
        .slice(-25)
        .reverse()
        .map(
          (ev) =>
            `<div class="voltex-ai-entry voltex-ai-${ev.level}">
              <strong>[${ev.level.toUpperCase()}]</strong> ${ev.source}: ${ev.message}
              ${ev.details ? `<small> (${ev.details})</small>` : ''}
            </div>`
        )
        .join('');
    };

    clearBtn?.addEventListener('click', () => {
      this.events = [];
      this.record('info', 'securityGuard.js', 'Historial limpiado manualmente');
      paint();
    });

    paint();
  }
}

export const voltexSecurity = new VoltexSecurityGuard();
