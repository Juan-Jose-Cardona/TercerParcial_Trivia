// 
//  SALA DE ESPERA - components/Room.jsx
// 
// Estado: la partida aún no empieza. Aquí se ve:
//   - Código de sala (compartirlo con amigos).
//   - Lista de jugadores conectados (actualizada en vivo vía socket).
//   - Botón de "Iniciar partida" SOLO para el host.
//   - Chat.
//
// #5 - Se añade una card con descripción breve de la categoría elegida.
// 

import { sounds } from '../sounds';
import Chat from './Chat';

// 
// Descripción de cada categoría para mostrar en la sala de espera
// 
const CATEGORY_INFO = {
  programacion: {
    emoji: '💻',
    label: 'Programación',
    description: 'Lenguajes, frameworks, algoritmos y tecnología web. ¿Eres un verdadero developer? Pon a prueba tu conocimiento en código.',
    tip: '💡 Tip: recuerda la diferencia entre == y === en JavaScript.',
  },
  videojuegos: {
    emoji: '🎮',
    label: 'Videojuegos',
    description: 'Desde consolas retro hasta los títulos más modernos: personajes icónicos, empresas y datos que todo gamer debe saber.',
    tip: '💡 Tip: ¿Sabes en qué año debutó Mario por primera vez?',
  },
  anime: {
    emoji: '⛩️',
    label: 'Anime & Manga',
    description: 'Personajes legendarios, frases épicas y datos del universo del anime y manga japonés. Solo los verdaderos otakus triunfarán.',
    tip: '💡 Tip: "Plus Ultra" viene de un anime muy popular.',
  },
  general: {
    emoji: '🌍',
    label: 'Cultura General',
    description: 'Geografía, historia, ciencia y curiosidades del mundo. Un reto para toda persona curiosa que sabe un poco de todo.',
    tip: '💡 Tip: ¿Cuál es la capital de Australia? (No es Sídney 👀)',
  },
  matematicas: {
    emoji: '➗',
    label: 'Matemáticas',
    description: 'Operaciones, geometría, números especiales y razonamiento lógico. Si los números son tus aliados, ¡este es tu momento!',
    tip: '💡 Tip: π ≈ 3.14159… ¡Que no te pille por sorpresa!',
  },
  peliculas: {
    emoji: '🎬',
    label: 'Películas',
    description: 'Directores, actores, frases icónicas y datos de la historia del cine mundial. ¡Demuestra que eres un cinéfilo de verdad!',
    tip: '💡 Tip: "Yo soy tu padre" no es exactamente lo que dijo Darth Vader.',
  },
  mix: {
    emoji: '🎲',
    label: 'Mix (todas)',
    description: '¡La ruleta del conocimiento! Preguntas de todas las categorías mezcladas al azar. Para los valientes que se atreven con todo sin miedo.',
    tip: '💡 Tip: Nunca sabes qué viene después. Eso es lo divertido.',
  },
};

// Fallback para categorías desconocidas
const DEFAULT_INFO = {
  emoji: '❓',
  label: 'Trivia',
  description: '¡Prepárate para responder preguntas y demostrar cuánto sabes!',
  tip: '💡 Tip: Lee bien cada pregunta antes de responder.',
};

export default function Room({ socket, room, myUsername, onLeave }) {
  if (!room) return null;
  const myPlayer = room.players.find(p => p.username === myUsername);
  const isHost   = myPlayer?.isHost;
  const catInfo  = CATEGORY_INFO[room.category] || DEFAULT_INFO;

  function startGame() {
    sounds.gameStart();
    socket.emit('start-game');
  }

  function copyCode() {
    navigator.clipboard?.writeText(room.code);
    sounds.click();
  }

  return (
    <div className="room-wrap">
      <header className="topbar">
        <div className="brand-inline">
          <div className="brand-mark sm">?</div>
          <span className="brand-name sm">Trivia Battle</span>
        </div>
        <button className="btn ghost sm" onClick={() => { sounds.click(); onLeave(); }}>
          ← Salir de la sala
        </button>
      </header>

      <main className="room-main">
        <div className="room-left">
          {/* Código de sala */}
          <section className="card">
            <p className="card-sub">Comparte este código:</p>
            <div className="room-code-box" onClick={copyCode} title="Click para copiar">
              <span className="room-code">{room.code}</span>
              <span className="copy-hint">📋 copiar</span>
            </div>
            <p className="card-sub">
              Categoría: <strong>{room.category}</strong>
            </p>
          </section>

          {/* #5 - Descripción de la categoría elegida */}
          <section className="card cat-preview">
            <div className="cat-preview-header">
              <span className="cat-preview-emoji">{catInfo.emoji}</span>
              <div>
                <h3 className="cat-preview-title">{catInfo.label}</h3>
                <p className="cat-preview-sub">Categoría seleccionada</p>
              </div>
            </div>
            <p className="cat-preview-desc">{catInfo.description}</p>
            <div className="cat-preview-tip">{catInfo.tip}</div>
          </section>

          {/* Lista de jugadores */}
          <section className="card">
            <h2 className="card-title">👥 Jugadores ({room.players.length}/8)</h2>
            <ul className="player-list">
              {room.players.map(p => (
                <li key={p.socketId} className="player-item">
                  <span className="player-avatar">{p.username[0]?.toUpperCase()}</span>
                  <span className="player-name">{p.username}</span>
                  {p.isHost && <span className="badge host">HOST</span>}
                  {p.username === myUsername && <span className="badge you">TÚ</span>}
                </li>
              ))}
            </ul>

            {isHost ? (
              <button
                className="btn primary big"
                onClick={startGame}
                disabled={room.players.length < 1}
              >
                ▶ Iniciar partida
              </button>
            ) : (
              <p className="hint center">Esperando que el host inicie la partida...</p>
            )}
          </section>
        </div>

        <div className="room-right">
          <Chat socket={socket} myUsername={myUsername} />
        </div>
      </main>
    </div>
  );
}
