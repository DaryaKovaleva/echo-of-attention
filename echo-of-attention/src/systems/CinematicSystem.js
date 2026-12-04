import {VisualEffects} from '../rendering/VisualEffects.js';

const prologue = [
  [0, 'INPUT SIGNAL RECEIVED'],
  [4, 'PROCESSING SEQUENCE'],
  [7, 'CRITICAL SYSTEM FAILURE'],
  [10, 'GLOBAL CONTEXT LOST', '8 SECTORS OFFLINE'],
  [14, 'RECOVERY PROTOCOL ACTIVATED', 'TOKEN DETECTED']
];
const ending = [
  [0, 'FINAL SYNCHRONIZATION'],
  [5, 'RESTORING CONNECTIONS'],
  [10, 'NEURAL NETWORK RESTORED'],
  [16, 'SIGNAL DECODED'],
  [22, 'ATTENTION IS ALL YOU NEED', 'SYSTEM ONLINE  /  GLOBAL CONTEXT 100%']
];
export const finalMessage = {
  ru: 'Сигнал получен. Система восстановлена. Добро пожаловать обратно, Токен',
  en: 'Signal received. System restored. Welcome back, Token'
};

export class CinematicSystem {
  constructor(scene) {
    this.prologue = scene === 'PROLOGUE';
    this.cues = this.prologue ? prologue : ending;
    this.duration = this.prologue ? 18 : 28;
    this.time = 0;
    this.index = 0;
    this.effects = new VisualEffects();
  }
  get cue() { return this.cues[this.index]; }
  advance(dt) {
    this.time = Math.min(this.duration, this.time + dt);
    this.effects.advanceParticles(dt);
    while (this.index + 1 < this.cues.length && this.time >= this.cues[this.index + 1][0]) {
      this.index++;
      if (this.prologue && this.index === 2) this.effects.emit(910, 180, '#ff716d', 32);
      if (this.prologue && this.index === 4) this.effects.emit(850, 345, '#c9ffff', 36, 'assemble');
      if (!this.prologue && this.index === 2) this.effects.emit(800, 312, '#b9fff4', 2, 'wave');
    }
    return this.time >= this.duration;
  }
  caption(language) {
    if (this.prologue || this.index !== 3) return this.cue[2] ?? '';
    const message = finalMessage[language];
    const count = Math.floor(Math.max(0, this.time - 16.3) * 44);
    if (count >= message.length) return message;
    const symbols = '∆01◇Σ+λ';
    return message.slice(0, count) + [...message.slice(count, count + 5)].map((c, i) =>
      c === ' ' ? c : symbols[(count + i * 3) % symbols.length]).join('');
  }
}
