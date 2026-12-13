// Real-time ambient sleep sound synthesizer using Web Audio API (no external MP3 files needed)
class SleepSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeNodes = [];
    this.currentType = null;
    this.volume = 0.55;
    this.timerId = null;
    this.remainingSecs = 0;
    this.onTimerTick = null;
    this.onStop = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  createNoiseBuffer(kind = "pink") {
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const out = buffer.getChannelData(0);

    if (kind === "white") {
      for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
      return buffer;
    }

    if (kind === "brown") {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 3.2;
      }
      return buffer;
    }

    // Pink noise (Paul Kellet's refined filter)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  play(type, timerMinutes = 15) {
    this.stop(true);
    this.ensureContext();
    this.currentType = type;

    const src = this.ctx.createBufferSource();
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    const layerGain = this.ctx.createGain();

    if (type === "rain") {
      src.buffer = this.createNoiseBuffer("pink");
      filter.type = "bandpass";
      filter.frequency.value = 950;
      filter.Q.value = 0.55;
      layerGain.gain.value = 0.65;
    } else if (type === "fire") {
      src.buffer = this.createNoiseBuffer("brown");
      filter.type = "lowpass";
      filter.frequency.value = 340;
      layerGain.gain.value = 0.85;

      // Subtle warm crackle modulation
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.45;
      lfoGain.gain.value = 120;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo);
    } else if (type === "pink") {
      src.buffer = this.createNoiseBuffer("pink");
      filter.type = "lowpass";
      filter.frequency.value = 1100;
      layerGain.gain.value = 0.5;
    } else {
      // Night breeze
      src.buffer = this.createNoiseBuffer("brown");
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 1.2;
      layerGain.gain.value = 0.7;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo);
    }

    src.connect(filter);
    filter.connect(layerGain);
    layerGain.connect(this.masterGain);
    src.start();
    this.activeNodes.push(src);

    this.setTimer(timerMinutes);
  }

  setVolume(val0to100) {
    this.volume = Math.max(0, Math.min(1, val0to100 / 100));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  setTimer(minutes) {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.currentType || minutes <= 0) {
      this.remainingSecs = 0;
      if (this.onTimerTick) this.onTimerTick(0);
      return;
    }
    this.remainingSecs = minutes * 60;
    if (this.onTimerTick) this.onTimerTick(this.remainingSecs);
    this.timerId = setInterval(() => {
      this.remainingSecs -= 1;
      if (this.onTimerTick) this.onTimerTick(Math.max(0, this.remainingSecs));
      if (this.remainingSecs <= 0) {
        this.stop();
      }
    }, 1000);
  }

  stop(silent = false) {
    this.activeNodes.forEach((n) => {
      try { n.stop(); } catch (_) {}
      try { n.disconnect(); } catch (_) {}
    });
    this.activeNodes = [];
    this.currentType = null;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.remainingSecs = 0;
    if (!silent && this.onStop) this.onStop();
  }
}

window.sleepAudio = new SleepSoundEngine();
