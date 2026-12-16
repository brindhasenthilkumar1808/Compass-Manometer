export class AudioDirector {
  constructor() {
    this.context = null;
    this.master = null;
    this.ambience = null;
    this.muted = false;
  }

  startAmbience() {
    if (this.muted || !this.ensureContext() || this.ambience) return;
    const length = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      channel[index] = (Math.random() * 2 - 1) * 0.22;
    }

    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const volume = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 360;
    volume.gain.value = 0.12;
    source.connect(filter);
    filter.connect(volume);
    volume.connect(this.master);
    source.start();
    this.ambience = source;
  }

  stopAmbience() {
    if (!this.ambience) return;
    this.ambience.stop();
    this.ambience.disconnect();
    this.ambience = null;
  }

  toggleMuted() {
    this.muted = !this.muted;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.context.currentTime, 0.04);
    }
    if (!this.muted) this.startAmbience();
    return this.muted;
  }

  play(name) {
    if (this.muted || !this.ensureContext()) return;
    const sounds = {
      start: [392, 523, 0.16],
      needle: [620, 0, 0.035],
      valve: [260, 196, 0.14],
      pass: [523, 784, 0.24],
      blowout: [120, 65, 0.42],
    };
    const [first, second, duration] = sounds[name] || sounds.needle;
    this.playTone(first, duration);
    if (second) {
      window.setTimeout(() => {
        if (!this.muted) this.playTone(second, duration * 0.72);
      }, duration * 420);
    }
  }

  playTone(frequency, duration) {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  ensureContext() {
    if (this.context) return true;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return false;
    this.context = new AudioContextType();
    this.master = this.context.createGain();
    this.master.gain.value = 0.42;
    this.master.connect(this.context.destination);
    return true;
  }
}
