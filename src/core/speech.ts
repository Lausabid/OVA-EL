// Asistente con voz en español (Web Speech API) + subtítulos. Una sola voz a la vez.
import { settingsStore, uiStore } from './state';

class Speech {
  private voice: SpeechSynthesisVoice | null = null;
  private supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  private id = 0;
  private speaking = false;
  private lastEnd = 0;
  private clearTimer: number | null = null;
  lastText: { speaker: string; text: string } | null = null;

  constructor() {
    if (!this.supported) return;
    const load = () => {
      const vs = window.speechSynthesis.getVoices();
      const es = vs.filter((v) => v.lang.toLowerCase().startsWith('es'));
      this.voice =
        es.find((v) => /es[-_]co/i.test(v.lang)) ||
        es.find((v) => /es[-_](mx|us|419|ar)/i.test(v.lang)) ||
        es[0] ||
        null;
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }

  get hasVoice() {
    return this.supported && !!this.voice;
  }

  /**
   * interrupt=true cancela lo que suene; interrupt=false se descarta si el asistente
   * está hablando o habló hace poco (evita voces superpuestas y mensajes repetitivos).
   */
  say(text: string, speaker = 'Ponchi', interrupt = true) {
    const now = performance.now();
    if (!interrupt && (this.speaking || now - this.lastEnd < 5000)) return false;
    this.cancel(false);
    const id = ++this.id;
    this.lastText = { speaker, text };
    const s = settingsStore.get();
    if (s.subtitles) uiStore.set({ subtitle: { speaker, text, id } });
    const fallbackMs = Math.max(3200, text.length * 68) + 800;
    const scheduleClear = (ms: number) => {
      if (this.clearTimer) window.clearTimeout(this.clearTimer);
      this.clearTimer = window.setTimeout(() => {
        if (this.id === id) {
          uiStore.set({ subtitle: null });
          this.speaking = false;
          this.lastEnd = performance.now();
        }
      }, ms);
    };
    const canVoice = this.supported && s.voiceOn && !s.muted && s.master > 0 && s.voiceVol > 0;
    if (!canVoice) {
      this.speaking = true;
      scheduleClear(fallbackMs);
      return true;
    }
    const sentences = text.match(/[^.!?¡¿]+[.!?]?/g)?.map((t) => t.trim()).filter(Boolean) ?? [text];
    this.speaking = true;
    sentences.forEach((sent, idx) => {
      const u = new SpeechSynthesisUtterance(sent);
      u.lang = this.voice?.lang ?? 'es-CO';
      if (this.voice) u.voice = this.voice;
      u.volume = Math.min(1, s.master * s.voiceVol);
      u.rate = speaker === 'Ponchi' ? 1.02 : 0.98;
      u.pitch = speaker === 'Ponchi' ? 1.25 : 1.05;
      if (idx === sentences.length - 1) {
        u.onend = () => {
          if (this.id === id) scheduleClear(1400);
        };
        u.onerror = () => {
          if (this.id === id) scheduleClear(1400);
        };
      }
      window.speechSynthesis.speak(u);
    });
    // seguro por si el navegador nunca dispara onend
    scheduleClear(fallbackMs + 4000);
    return true;
  }

  repeat() {
    if (this.lastText) this.say(this.lastText.text, this.lastText.speaker, true);
  }

  cancel(clearSubtitle = true) {
    if (this.supported) window.speechSynthesis.cancel();
    this.speaking = false;
    if (clearSubtitle) uiStore.set({ subtitle: null });
  }
}

export const speech = new Speech();
settingsStore.subscribe(() => {
  const s = settingsStore.get();
  if (s.muted || !s.voiceOn) speech.cancel(false);
});
