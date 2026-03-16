
class AudioService {
  private ctx: AudioContext | null = null;
  private wormholeOsc: OscillatorNode | null = null;
  private wormholeGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private lfo: OscillatorNode | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  public playDialClick() {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  public playEngage() {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(40, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 1.5);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2000, this.ctx.currentTime + 1.5);

    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 2);
  }

  public startWormholeHum() {
    this.init();
    if (!this.ctx || this.wormholeOsc) return;

    this.wormholeOsc = this.ctx.createOscillator();
    this.wormholeGain = this.ctx.createGain();
    this.filter = this.ctx.createBiquadFilter();
    this.lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();

    this.wormholeOsc.type = 'triangle';
    this.wormholeOsc.frequency.setValueAtTime(60, this.ctx.currentTime);

    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(400, this.ctx.currentTime);
    this.filter.Q.setValueAtTime(10, this.ctx.currentTime);

    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(3, this.ctx.currentTime); // 3Hz "bubble" pulse
    lfoGain.gain.setValueAtTime(200, this.ctx.currentTime);

    this.wormholeGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.wormholeGain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + 1);

    this.lfo.connect(lfoGain);
    lfoGain.connect(this.filter.frequency);
    
    this.wormholeOsc.connect(this.filter);
    this.filter.connect(this.wormholeGain);
    this.wormholeGain.connect(this.ctx.destination);

    this.wormholeOsc.start();
    this.lfo.start();
  }

  public stopWormholeHum() {
    if (!this.ctx || !this.wormholeGain || !this.wormholeOsc || !this.lfo) return;

    const now = this.ctx.currentTime;
    this.wormholeGain.gain.cancelScheduledValues(now);
    this.wormholeGain.gain.setValueAtTime(this.wormholeGain.gain.value, now);
    this.wormholeGain.gain.exponentialRampToValueAtTime(0.001, now + 1);

    const osc = this.wormholeOsc;
    const lfo = this.lfo;
    setTimeout(() => {
      osc.stop();
      lfo.stop();
    }, 1000);

    this.wormholeOsc = null;
    this.wormholeGain = null;
    this.filter = null;
    this.lfo = null;
  }

  public playArrival() {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.5);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.5);
  }
}

export const audioService = new AudioService();
