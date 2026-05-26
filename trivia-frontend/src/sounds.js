// 
//  SONIDOS - sounds.js
// 
// En vez de descargar archivos .mp3, GENERAMOS los sonidos en tiempo real
// con la Web Audio API. Esto tiene 3 ventajas:
//   1. Cero archivos en el proyecto (más limpio).
//   2. No hay latencia de carga: están listos al instante.
//   3. Se pueden afinar (frecuencia, duración) cambiando 1 número.
//
// Cómo funciona la Web Audio API en cristiano:
//   - Creas un AudioContext (un "estudio de grabación" virtual).
//   - Creas un OscillatorNode (un generador de ondas tipo sintetizador).
//   - Lo conectas a un GainNode (control de volumen) y de ahí al "altavoz".
//   - Arrancas y paras el oscilador.
//
// Exportamos un objeto `sounds` con métodos: correct(), wrong(), tick(),
// gameStart(), gameOver(), powerUp(), click(). Cada uno hace su sonido.
// 

let ctx = null;

// El AudioContext sólo se puede crear DESPUÉS de la primera interacción
// del usuario (los navegadores lo bloquean por seguridad). Por eso lo
// inicializamos perezosamente la primera vez que se necesita.
function getCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio no disponible', e);
    }
  }
  return ctx;
}

// Habilitamos el sonido tras el primer click/tecla. Algunos navegadores
// dejan el AudioContext en 'suspended' hasta que ocurra una interacción.
function ensureRunning() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume();
}
window.addEventListener('click', ensureRunning, { once: true });
window.addEventListener('keydown', ensureRunning, { once: true });

// Estado de "muteo" global. El usuario puede activar/desactivar todo el audio.
let muted = false;
export function setMuted(value) { muted = !!value; }
export function isMuted() { return muted; }

// 
// playTone(frequency, duration, type, volume)
// Reproduce un tono simple. `type` es la forma de onda:
//   'sine'     → suave (campana, beep amigable)
//   'square'   → arcade (8-bit)
//   'triangle' → intermedio (más cálido que square)
//   'sawtooth' → ronco (alarma)
// 
function playTone(frequency, duration = 0.15, type = 'sine', volume = 0.15) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;

  const osc  = c.createOscillator();
  const gain = c.createGain();

  osc.type = type;
  osc.frequency.value = frequency;

  // Envolvente sencilla: ataque rápido, decaimiento gradual (evita "clicks").
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(volume, c.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);

  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration);
}

// 
// Pequeñas "melodías": cadenas de notas con retardo.
// 
function playSequence(notes) {
  if (muted) return;
  notes.forEach(([freq, delay, dur, type, vol], _) => {
    setTimeout(() => playTone(freq, dur || 0.15, type || 'sine', vol || 0.15), delay);
  });
}

// Exportamos un objeto con métodos amigables.
// Las frecuencias siguen notas musicales (A4 = 440Hz, etc.).
export const sounds = {
  // Click suave de UI
  click()      { playTone(600, 0.05, 'sine', 0.08); },

  // Acertar pregunta: arpegio ascendente alegre (do-mi-sol)
  correct()    { playSequence([
                  [523, 0,   0.12, 'triangle', 0.18],
                  [659, 80,  0.12, 'triangle', 0.18],
                  [784, 160, 0.20, 'triangle', 0.20]
                ]); },

  // Fallar pregunta: dos notas graves descendentes
  wrong()      { playSequence([
                  [220, 0,   0.18, 'sawtooth', 0.14],
                  [165, 150, 0.25, 'sawtooth', 0.14]
                ]); },

  // Tick del cronómetro cuando queda poco tiempo
  tick()       { playTone(880, 0.05, 'square', 0.08); },

  // Inicio de partida: fanfarria corta
  gameStart()  { playSequence([
                  [523, 0,   0.10, 'square', 0.15],
                  [659, 100, 0.10, 'square', 0.15],
                  [784, 200, 0.10, 'square', 0.15],
                  [1047,300, 0.25, 'square', 0.18]
                ]); },

  // Fin de partida: melodía un poco más larga
  gameOver()   { playSequence([
                  [784, 0,   0.15, 'triangle', 0.18],
                  [659, 200, 0.15, 'triangle', 0.18],
                  [523, 400, 0.15, 'triangle', 0.18],
                  [392, 600, 0.30, 'triangle', 0.20]
                ]); },

  // Power-up activado: "whoosh" ascendente
  powerUp()    { playSequence([
                  [440, 0,   0.08, 'sine', 0.12],
                  [659, 60,  0.08, 'sine', 0.12],
                  [880, 120, 0.15, 'sine', 0.14]
                ]); }
};
