// 4 completely distinct stage soundtracks & sound-effect palettes!
const STAGE_PROFILES = {
  // Stage 1: Classic upbeat Green Hill chiptune
  greenHill: {
    tempoMs: 170,
    leadWave: 'triangle',
    bassWave: 'sine',
    lead: [
      523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25,
    ],
    bass: [
      130.81, 130.81, 196.0, 196.0, 174.61, 174.61, 196.0, 196.0,
      130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.0, 196.0,
    ],
    ringNotes: [1046.5, 1318.5],
    ringWave: 'triangle',
    jump: { from: 250, to: 760, wave: 'square' },
    spring: { from: 190, to: 960, wave: 'sine' },
    boost: { from: 320, to: 1280, chord: [523.25, 659.25, 1046.5] },
    pop: { from: 420, to: 120, chirp: 1480 },
  },

  // Stage 2: Tropical Sunset Beach marimba / steel-drum groove!
  sunsetBeach: {
    tempoMs: 185,
    leadWave: 'sine',
    bassWave: 'triangle',
    lead: [
      587.33, 0, 739.99, 880.0, 739.99, 0, 659.25, 587.33,
      493.88, 587.33, 739.99, 0, 987.77, 880.0, 739.99, 659.25,
    ],
    bass: [
      146.83, 0, 220.0, 146.83, 196.0, 0, 246.94, 196.0,
      146.83, 0, 220.0, 146.83, 220.0, 196.0, 164.81, 146.83,
    ],
    ringNotes: [880.0, 1174.66, 1479.98], // bright marimba triad!
    ringWave: 'sine',
    jump: { from: 310, to: 880, wave: 'sine' }, // bubbly splash jump
    spring: { from: 260, to: 1180, wave: 'triangle' },
    boost: { from: 293.66, to: 1174.66, chord: [587.33, 739.99, 1174.66] },
    pop: { from: 540, to: 180, chirp: 1760 },
  },

  // Stage 3: Playful Candy Land music-box & xylophone pops!
  candyLand: {
    tempoMs: 155,
    leadWave: 'sine',
    bassWave: 'triangle',
    lead: [
      659.25, 783.99, 1046.5, 987.77, 880.0, 1046.5, 1318.5, 0,
      1174.66, 1046.5, 880.0, 783.99, 880.0, 987.77, 1046.5, 1318.5,
    ],
    bass: [
      261.63, 196.0, 261.63, 196.0, 220.0, 174.61, 261.63, 196.0,
      293.66, 220.0, 261.63, 196.0, 220.0, 246.94, 261.63, 329.63,
    ],
    ringNotes: [1318.5, 1661.22, 1975.53], // sweet high music-box sparkle!
    ringWave: 'sine',
    jump: { from: 420, to: 1150, wave: 'triangle' }, // bouncy candy pop!
    spring: { from: 340, to: 1420, wave: 'sine' },
    boost: { from: 440, to: 1760, chord: [659.25, 880.0, 1318.5] },
    pop: { from: 680, to: 260, chirp: 2093 },
  },

  // Stage 4: Starlight Space retro synthwave & laser effects!
  starlight: {
    tempoMs: 145,
    leadWave: 'sawtooth',
    bassWave: 'square',
    lead: [
      440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 523.25, 659.25,
      587.33, 698.46, 880.0, 1046.5, 987.77, 880.0, 783.99, 659.25,
    ],
    bass: [
      110.0, 110.0, 164.81, 110.0, 130.81, 130.81, 196.0, 130.81,
      146.83, 146.83, 220.0, 146.83, 164.81, 164.81, 196.0, 164.81,
    ],
    ringNotes: [1174.66, 1567.98, 2093.0], // crystalline space chimes!
    ringWave: 'triangle',
    jump: { from: 620, to: 1480, wave: 'sawtooth' }, // sci-fi jet boost jump!
    spring: { from: 180, to: 1620, wave: 'sawtooth' }, // warp bounce!
    boost: { from: 220, to: 1960, chord: [440.0, 659.25, 1318.5] },
    pop: { from: 920, to: 160, chirp: 1975.5 },
  },

  // Stage 5: Block World (Minecraft-inspired calm-playful kalimba/piano + XP orb chimes!)
  blockWorld: {
    tempoMs: 205,
    leadWave: 'sine',
    bassWave: 'triangle',
    lead: [
      523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 523.25,
      440.0, 0, 523.25, 659.25, 783.99, 0, 1046.5, 783.99,
    ],
    bass: [
      130.81, 0, 196.0, 0, 174.61, 0, 196.0, 0,
      110.0, 0, 164.81, 0, 174.61, 0, 196.0, 130.81,
    ],
    ringNotes: [1479.98, 1864.66], // Crystalline XP-orb sparkle!
    ringWave: 'sine',
    jump: { from: 220, to: 520, wave: 'triangle' }, // Crisp blocky pop!
    spring: { from: 170, to: 880, wave: 'square' }, // Piston launch!
    boost: { from: 261.63, to: 1046.5, chord: [523.25, 783.99, 1046.5] },
    pop: { from: 340, to: 110, chirp: 1661.2 },
  },
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.stageId = 'greenHill';
  }

  get profile() {
    return STAGE_PROFILES[this.stageId] || STAGE_PROFILES.greenHill;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  setStage(stageId) {
    if (!STAGE_PROFILES[stageId]) return;
    const changed = this.stageId !== stageId;
    this.stageId = stageId;
    if (changed && this.musicTimer) {
      // Restart loop seamlessly with the new stage's tempo and melody!
      this.stopMusic();
      this.musicStep = 0;
      this.startMusic();
    }
  }

  _tone(freq, duration, type = 'sine', vol = 0.14, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx || !freq) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStageSelectPreview(stageId) {
    this.unlock();
    this.stageId = stageId;
    const p = this.profile;
    // Play a short cheerful signature jingle so the child hears the stage's unique sound!
    p.ringNotes.forEach((n, i) => {
      this._tone(n * 0.75, 0.18, p.ringWave, 0.12, i * 0.07);
    });
  }

  playRing() {
    const p = this.profile;
    p.ringNotes.forEach((n, i) => {
      this._tone(n, 0.14 + i * 0.05, i === 0 ? p.ringWave : 'sine', 0.11, i * 0.045);
    });
  }

  playDiamond() {
    // Iconic shimmering XP-orb / Diamond pickup chime!
    this._tone(1174.66, 0.14, 'sine', 0.14, 0);
    this._tone(1567.98, 0.18, 'triangle', 0.14, 0.055);
    this._tone(2349.32, 0.28, 'sine', 0.13, 0.11);
  }

  playJump() {
    const j = this.profile.jump;
    const vol = j.wave === 'sawtooth' || j.wave === 'square' ? 0.06 : 0.12;
    this._tone(j.from, 0.2, j.wave, vol, 0, j.to);
  }

  playRoll() {
    const base = this.stageId === 'starlight' ? 320 : this.stageId === 'candyLand' ? 280 : 180;
    this._tone(base, 0.16, 'sawtooth', 0.055, 0, base * 2.8);
  }

  playSpring() {
    const s = this.profile.spring;
    this._tone(s.from, 0.34, s.wave, 0.15, 0, s.to);
    this._tone(s.from * 1.8, 0.25, 'triangle', 0.09, 0.04, s.to * 1.25);
  }

  playBoost() {
    const b = this.profile.boost;
    this._tone(b.from, 0.32, 'sawtooth', 0.08, 0, b.to);
    b.chord.forEach((n, i) => {
      this._tone(n, 0.24, 'triangle', 0.11, 0.04 + i * 0.055);
    });
  }

  playPop() {
    const p = this.profile.pop;
    this._tone(p.from, 0.12, 'square', 0.08, 0, p.to);
    this._tone(p.chirp * 0.6, 0.15, 'sine', 0.11, 0.06, p.chirp);
  }

  playZombiePop() {
    // Playful comical blocky zombie "uugh-POP!" + XP chime!
    this._tone(165, 0.14, 'sawtooth', 0.08, 0, 95);
    this._tone(420, 0.1, 'square', 0.07, 0.06, 220);
    this._tone(1318.5, 0.14, 'sine', 0.11, 0.1, 1760);
  }

  playBump() {
    this._tone(260, 0.18, 'triangle', 0.14, 0, 95);
    this._tone(180, 0.22, 'sine', 0.11, 0.08, 70);
  }

  playSuperSonic() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this._tone(n, 0.28, 'triangle', 0.14, i * 0.075);
    });
  }

  playStageClearFanfare() {
    // Celebratory victory melody adapted to each stage's timbre!
    const p = this.profile;
    const wave = p.leadWave === 'sawtooth' ? 'triangle' : p.leadWave;
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    const delays = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.64];
    melody.forEach((n, i) => {
      this._tone(n, 0.3, wave, 0.14, delays[i]);
    });
  }

  playCountdownBeep(isGo = false) {
    if (isGo) {
      this._tone(880, 0.36, 'triangle', 0.16, 0);
      this._tone(1318.5, 0.42, 'sine', 0.14, 0.04);
    } else {
      this._tone(440, 0.16, 'triangle', 0.14, 0);
    }
  }

  playBlockPlace() {
    // Crisp woody Minecraft block-place thud!
    this._tone(210, 0.08, 'triangle', 0.16, 0, 140);
    this._tone(340, 0.06, 'sine', 0.1, 0.015, 280);
  }

  playBlockBreak() {
    // Crunchy pixel block break!
    this._tone(320, 0.09, 'square', 0.08, 0, 95);
    this._tone(190, 0.11, 'sawtooth', 0.07, 0.03, 70);
  }

  playTntBoom() {
    // Playful cartoon TNT explosion rumble!
    this._tone(130, 0.42, 'sawtooth', 0.16, 0, 35);
    this._tone(95, 0.48, 'triangle', 0.18, 0.02, 28);
    this._tone(520, 0.18, 'square', 0.07, 0.04, 110);
  }

  startMusic() {
    if (this.musicTimer) return;
    const p = this.profile;
    const leadVol = p.leadWave === 'sawtooth' ? 0.032 : 0.048;
    const bassVol = p.bassWave === 'square' ? 0.028 : 0.048;

    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const cur = this.profile;
      const idx = this.musicStep % cur.lead.length;
      const note = cur.lead[idx];
      const bassNote = cur.bass[idx];

      if (note > 0) {
        // Add a soft sparkly overtone in Candy Land and tropical bounce in Sunset Beach!
        const dur = this.stageId === 'candyLand' ? 0.11 : this.stageId === 'sunsetBeach' ? 0.15 : 0.14;
        this._tone(note, dur, cur.leadWave, leadVol, 0);
        if (this.stageId === 'candyLand') {
          this._tone(note * 2, 0.07, 'sine', 0.022, 0.01);
        } else if (this.stageId === 'sunsetBeach' && idx % 4 === 2) {
          // Soft steel-drum harmonic shimmer
          this._tone(note * 1.5, 0.1, 'sine', 0.022, 0.015);
        }
      }
      if (bassNote > 0 && (idx % 2 === 0 || this.stageId === 'starlight')) {
        this._tone(bassNote, 0.2, cur.bassWave, bassVol, 0);
      }
      this.musicStep++;
    }, p.tempoMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
