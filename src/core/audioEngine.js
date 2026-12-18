/**
 * C-PRE Voltex — Motor de audio y música espacial (src/core/audioEngine.js)
 * Genera música ambiental y efectos de sonido con Web Audio API (sin archivos externos).
 */

class VoltexAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicNodes = [];
    this.isMusicPlaying = false;

    this.config = {
      soundEnabled: true,
      musicEnabled: true,
      masterVolume: 0.7,
      musicVolume: 0.35,
      sfxVolume: 0.6,
      track: 'voltex-orbital-pulse',
    };

    // Perfiles de música generativa para la bienvenida y el centro de mando
    this.tracks = {
      'voltex-orbital-pulse': {
        label: 'Orbital Pulse',
        baseFreq: 55, // A1 profundo
        harmonyRatio: 1.5, // Quinta justa
        lfoRate: 0.12,
      },
      'abyssal-horizon': {
        label: 'Abyssal Horizon',
        baseFreq: 48.99, // G1
        harmonyRatio: 1.498,
        lfoRate: 0.08,
      },
      'neural-drift': {
        label: 'Neural Drift',
        baseFreq: 65.41, // C2
        harmonyRatio: 1.25,
        lfoRate: 0.18,
      },
    };
  }

  // 1. Inicializa o reanuda el AudioContext (requiere interacción del usuario en móvil/desktop)
  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return true;
  }

  // 2. Aplica volúmenes y silenciados de forma suave
  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const effectiveMaster = this.config.soundEnabled ? this.config.masterVolume : 0;
    const effectiveMusic = this.config.musicEnabled ? this.config.musicVolume : 0;

    this.masterGain.gain.setTargetAtTime(effectiveMaster, now, 0.08);
    this.musicGain.gain.setTargetAtTime(effectiveMusic, now, 0.15);
    this.sfxGain.gain.setTargetAtTime(this.config.sfxVolume, now, 0.05);
  }

  // 3. Inicia la música espacial ambiental
  startMusic(trackId = this.config.track) {
    if (!this.ensureContext()) return;
    this.stopMusic();

    const track = this.tracks[trackId] || this.tracks['voltex-orbital-pulse'];
    this.config.track = trackId in this.tracks ? trackId : 'voltex-orbital-pulse';

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = 'sawtooth';
    osc1.frequency.value = track.baseFreq;

    osc2.type = 'triangle';
    osc2.frequency.value = track.baseFreq * track.harmonyRatio;

    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 2.5;

    lfo.type = 'sine';
    lfo.frequency.value = track.lfoRate;
    lfoGain.gain.value = 180;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.musicGain);

    osc1.start();
    osc2.start();
    lfo.start();

    this.musicNodes = [osc1, osc2, lfo, lfoGain, filter];
    this.isMusicPlaying = true;
    this.applyVolumes();
  }

  // 4. Detiene la música de forma limpia
  stopMusic() {
    for (const node of this.musicNodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {
        // Ignora nodos ya detenidos
      }
    }
    this.musicNodes = [];
    this.isMusicPlaying = false;
  }

  // 5. Efectos de sonido cortos para botones y notificaciones
  playSfx(type = 'click') {
    if (!this.config.soundEnabled || !this.ensureContext()) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (type === 'alert') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else if (type === 'unlock') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.35);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  // 6. Actualización parcial de ajustes (usable por el panel de Ajustes o IA)
  updateConfig(partial = {}) {
    this.config = { ...this.config, ...partial };
    this.applyVolumes();

    if (partial.track && this.isMusicPlaying) {
      this.startMusic(partial.track);
    } else if (partial.musicEnabled === false && this.isMusicPlaying) {
      this.stopMusic();
    } else if (partial.musicEnabled === true && !this.isMusicPlaying) {
      this.startMusic(this.config.track);
    }
  }

  getTracks() {
    return Object.entries(this.tracks).map(([id, data]) => ({
      id,
      label: data.label,
    }));
  }
}

export const voltexAudio = new VoltexAudioEngine();
