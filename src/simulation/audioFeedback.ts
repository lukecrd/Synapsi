/**
 * Procedural Web Audio bio-feedback synthesizer for action potentials and STDP updates.
 * Zero external files — purely oscillator-based synthesis unlocked on first user gesture.
 */
class BioAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private lastSpikeAudio = 0;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value) {
      this.ensureContext();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        /* autoplay policy ignored until gesture */
      });
    }
    return this.ctx;
  }

  playSpike(kind: 'excitatory' | 'inhibitory', intensity = 1) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    // Rate-limit clicks so cascades sound musical and clean
    if (nowMs - this.lastSpikeAudio < 55) return;
    this.lastSpikeAudio = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const baseFreq = kind === 'excitatory' ? 520 + Math.random() * 140 : 290 + Math.random() * 60;
    osc.type = kind === 'excitatory' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.4, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, t + 0.055);

    const vol = Math.min(0.09, 0.045 * intensity);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  playPlasticity(kind: 'LTP' | 'LTD') {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (kind === 'LTP') {
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.09);
    } else {
      osc.frequency.setValueAtTime(380, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.09);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const bioAudio = new BioAudioEngine();
