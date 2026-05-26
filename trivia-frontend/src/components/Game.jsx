// 
//  PANTALLA DE JUEGO - components/Game.jsx
// 
// Aquí pasa todo durante una partida:
//   - Llega una pregunta → la mostramos, arrancamos el cronómetro local.
//   - El usuario escoge una opción → la enviamos por socket y "bloqueamos" su UI.
//   - El servidor manda el resultado → coloreamos verde/rojo, mostramos puntaje.
//   - Cuando se acaba la última pregunta → llega 'game-over' con el ranking.
//
// CAMBIOS:
//   #1 - Conteo de respuestas correctas/incorrectas en topbar y game-over.
//   #2 - Popup "¿Por qué no respondiste?" al agotar el tiempo sin responder.
//   #4 - Toast animado al activar un power-up.
// 

import { useEffect, useRef, useState, useCallback } from 'react';
import { sounds } from '../sounds';
import Chat from './Chat';

// ----------------------------------------------------------------
// Sub-componente: contenedor de Toasts (power-ups)
// ----------------------------------------------------------------
function ToastContainer({ toasts, onRemove }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`toast toast-${t.type}`}
          onClick={() => onRemove(t.id)}
        >
          <span className="toast-icon">{t.icon}</span>
          <div className="toast-body">
            <span className="toast-title">{t.title}</span>
            <span className="toast-msg">{t.message}</span>
          </div>
          <button className="toast-close" onClick={(e) => { e.stopPropagation(); onRemove(t.id); }}>×</button>
        </div>
      ))}
    </div>
  );
}

// ----------------------------------------------------------------
// Sub-componente: Popup "¿Por qué no respondiste?"
// ----------------------------------------------------------------
const NO_ANSWER_MSGS = [
  "¡El tiempo voló y te quedaste en blanco! 😴",
  "¿Te fuiste a buscar la respuesta en Google? 😅",
  "¡Hasta las piedras responden más rápido! 🪨",
  "¿Meditando en plena pregunta? 🧘‍♂️",
  "¡El silencio también es una respuesta… pero no suma puntos! 🤫",
];

function NoAnswerPopup({ onClose }) {
  const msg = NO_ANSWER_MSGS[Math.floor(Math.random() * NO_ANSWER_MSGS.length)];
  return (
    <div className="popup-overlay" onClick={onClose}>
      <div className="popup-card" onClick={e => e.stopPropagation()}>
        <div className="popup-emoji">🤔</div>
        <h3 className="popup-title">¿Por qué no respondiste?</h3>
        <p className="popup-body">{msg}</p>
        <p className="popup-hint">La respuesta correcta ya fue marcada.</p>
        <button className="btn primary sm" onClick={onClose}>¡Entendido!</button>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------
// Componente principal
// ----------------------------------------------------------------
export default function Game({ socket, players: initialPlayers, myUsername, onBackToLobby }) {
  // Estado del juego
  const [question, setQuestion]       = useState(null);
  const [phase, setPhase]             = useState('waiting');
  const [timeLeft, setTimeLeft]       = useState(0);
  const [selected, setSelected]       = useState(null);
  const [correctIdx, setCorrectIdx]   = useState(null);
  const [players, setPlayers]         = useState(initialPlayers || []);
  const [hiddenByFifty, setHiddenByFifty] = useState([]);
  const [extraSeconds, setExtraSeconds]   = useState(0);
  const [doubleArmed, setDoubleArmed]     = useState(false);
  const [finalRanking, setFinalRanking]   = useState(null);

  // #1 - Conteo de aciertos/fallos
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount]     = useState(0);

  // #2 - Popup sin respuesta
  const [showNoAnswerPopup, setShowNoAnswerPopup] = useState(false);
  const noAnswerShownRef = useRef(false); // evita doble-disparo en el interval

  // #4 - Toasts
  const [toasts, setToasts]   = useState([]);
  const toastIdRef            = useRef(0);

  // Refs de control
  const tickRef       = useRef(null);
  const lastTickAt    = useRef(0);
  const selectedRef   = useRef(null); // ref para leer selected dentro del interval sin closure stale

  // ----------------------------------------------------------------
  // Helpers de Toast
  // ----------------------------------------------------------------
  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  function addToast(title, message, icon, type = 'power') {
    const id = ++toastIdRef.current;
    setToasts(prev => [...prev, { id, title, message, icon, type }]);
    setTimeout(() => removeToast(id), 3800);
  }

  // ----------------------------------------------------------------
  // Listeners de socket
  // ----------------------------------------------------------------
  useEffect(() => {
    if (!socket) return;

    const onNewQuestion = (q) => {
      setQuestion(q);
      setPhase('question');
      setSelected(null);
      selectedRef.current = null;
      setCorrectIdx(null);
      setHiddenByFifty([]);
      setExtraSeconds(0);
      setDoubleArmed(false);
      setTimeLeft(q.secondsPerQuestion);
      setShowNoAnswerPopup(false);
      noAnswerShownRef.current = false;
      sounds.click();
    };

    const onResult = ({ correctIdx, answers, players: updated }) => {
      setCorrectIdx(correctIdx);
      setPhase('reveal');
      setPlayers(updated);
      setShowNoAnswerPopup(false);
      stopTimer();

      // #1 - Conteo
      const mine = answers[socket.id];
      if (mine?.correct) {
        sounds.correct();
        setCorrectCount(c => c + 1);
      } else {
        sounds.wrong();
        setWrongCount(w => w + 1);
      }
    };

    const onProgress = ({ players: updated }) => setPlayers(updated);

    const onGameOver = ({ ranking }) => {
      setFinalRanking(ranking);
      setPhase('over');
      sounds.gameOver();
      stopTimer();
    };

    socket.on('new-question',     onNewQuestion);
    socket.on('question-result',  onResult);
    socket.on('players-progress', onProgress);
    socket.on('game-over',        onGameOver);

    return () => {
      socket.off('new-question',     onNewQuestion);
      socket.off('question-result',  onResult);
      socket.off('players-progress', onProgress);
      socket.off('game-over',        onGameOver);
      stopTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  // ----------------------------------------------------------------
  // Cronómetro local (visual).
  // Usamos selectedRef en lugar de selected para evitar closure stale.
  // ----------------------------------------------------------------
  useEffect(() => {
    if (phase !== 'question') return;
    stopTimer();
    lastTickAt.current = Date.now();
    tickRef.current = setInterval(() => {
      const now     = Date.now();
      const elapsed = (now - lastTickAt.current) / 1000;
      lastTickAt.current = now;

      setTimeLeft(prev => {
        const next = prev - elapsed;
        if (next <= 0) {
          stopTimer();
          // Si no contesté, mando una "no respuesta"
          if (selectedRef.current === null) {
            socket?.emit('submit-answer', { optionIdx: null, timeLeft: 0 });
            // #2 - Mostrar popup solo una vez
            if (!noAnswerShownRef.current) {
              noAnswerShownRef.current = true;
              setShowNoAnswerPopup(true);
            }
          }
          return 0;
        }
        // Tick de aviso en los últimos 5 s
        if (Math.ceil(next) !== Math.ceil(prev) && Math.ceil(next) <= 5) {
          sounds.tick();
        }
        return next;
      });
    }, 200);
    return stopTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, question]);

  function stopTimer() {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }

  // ----------------------------------------------------------------
  // Responder a una pregunta
  // ----------------------------------------------------------------
  function answer(idx) {
    if (phase !== 'question' || selectedRef.current !== null) return;
    if (hiddenByFifty.includes(idx)) return;
    selectedRef.current = idx;
    setSelected(idx);
    socket.emit('submit-answer', { optionIdx: idx, timeLeft });
    sounds.click();
  }

  // ----------------------------------------------------------------
  // Power-ups: #4 - toast al activar
  // ----------------------------------------------------------------
  function usePower(type) {
    if (phase !== 'question' || selectedRef.current !== null) return;
    socket.emit('use-power-up', { type }, (result) => {
      if (!result || !result.ok) return;
      sounds.powerUp();
      if (result.type === 'fifty') {
        setHiddenByFifty(result.hide || []);
        addToast('¡50/50 activado!', 'Se eliminaron 2 opciones incorrectas.', '½');
      } else if (result.type === 'time') {
        setTimeLeft(t => t + (result.extraSeconds || 5));
        setExtraSeconds(s => s + (result.extraSeconds || 5));
        addToast('¡Tiempo extra!', `+${result.extraSeconds || 5} segundos añadidos.`, '⏰');
      } else if (result.type === 'double') {
        setDoubleArmed(true);
        addToast('¡Doble puntuación!', 'Si aciertas, ganas el doble de puntos.', '×2');
      }
    });
  }

  // ----------------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------------
  const me            = players.find(p => p.username === myUsername);
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  // ── Pantalla final ──────────────────────────────────────────────
  if (phase === 'over' && finalRanking) {
    const myRank = finalRanking.find(p => p.username === myUsername);
    return (
      <div className="game-wrap">
        <header className="topbar">
          <div className="brand-inline">
            <div className="brand-mark sm">?</div>
            <span className="brand-name sm">Trivia Battle</span>
          </div>
          <button className="btn ghost sm" onClick={onBackToLobby}>← Volver al lobby</button>
        </header>
        <main className="gameover-main">
          <section className="card big center">
            <h1 className="big-title">🏆 ¡Partida terminada!</h1>

            {/* #1 - Estadísticas personales */}
            {myRank && (
              <div className="my-stats">
                <div className="stat-box stat-correct">
                  <div className="stat-num">{correctCount}</div>
                  <div className="stat-label">✅ Correctas</div>
                </div>
                <div className="stat-box stat-wrong">
                  <div className="stat-num">{wrongCount}</div>
                  <div className="stat-label">❌ Incorrectas</div>
                </div>
                <div className="stat-box stat-score">
                  <div className="stat-num">{myRank.score}</div>
                  <div className="stat-label">⭐ Puntos</div>
                </div>
              </div>
            )}

            <div className="podium">
              {finalRanking.slice(0, 3).map((p, i) => (
                <div key={i} className={`podium-step pos-${i + 1}`}>
                  <div className="podium-medal">{['🥇', '🥈', '🥉'][i]}</div>
                  <div className="podium-name">{p.username}</div>
                  <div className="podium-score">{p.score}</div>
                </div>
              ))}
            </div>
            {finalRanking.length > 3 && (
              <ul className="rank-rest">
                {finalRanking.slice(3).map((p, i) => (
                  <li key={i}><span>#{i + 4} {p.username}</span><span>{p.score}</span></li>
                ))}
              </ul>
            )}
            <button className="btn primary big" onClick={onBackToLobby}>Volver al lobby</button>
          </section>
        </main>
      </div>
    );
  }

  // ── Pantalla de juego ───────────────────────────────────────────
  return (
    <div className="game-wrap">
      {/* #4 - Toasts */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* #2 - Popup sin respuesta */}
      {showNoAnswerPopup && (
        <NoAnswerPopup onClose={() => setShowNoAnswerPopup(false)} />
      )}

      <header className="topbar">
        <div className="brand-inline">
          <div className="brand-mark sm">?</div>
          <span className="brand-name sm">Trivia Battle</span>
        </div>
        <div className="topbar-right">
          {/* #1 - Contador en vivo */}
          <div className="live-stats">
            <span className="live-stat live-correct">✅ {correctCount}</span>
            <span className="live-stat live-wrong">❌ {wrongCount}</span>
          </div>
          {me && <span className="user-chip">⭐ {me.score} pts</span>}
        </div>
      </header>

      <main className="game-main">
        <div className="game-left">
          {/* --- Pregunta --- */}
          <section className="card question-card">
            {question ? (
              <>
                <div className="q-meta">
                  <span className="q-counter">Pregunta {question.index + 1} / {question.total}</span>
                  <span className={`q-timer ${timeLeft <= 5 ? 'urgent' : ''}`}>
                    ⏱ {Math.max(0, Math.ceil(timeLeft))}s
                    {extraSeconds > 0 && <span className="bonus-flag">+{extraSeconds}</span>}
                  </span>
                </div>
                <div className="q-bar-wrap">
                  <div
                    className={`q-bar ${timeLeft <= 5 ? 'urgent' : ''}`}
                    style={{ width: `${(timeLeft / (question.secondsPerQuestion + extraSeconds)) * 100}%` }}
                  />
                </div>

                <h2 className="q-text">{question.question}</h2>

                <div className="opts">
                  {question.options.map((opt, idx) => {
                    let cls = 'opt';
                    if (hiddenByFifty.includes(idx)) cls += ' hidden-opt';
                    if (selected === idx)            cls += ' selected';
                    if (phase === 'reveal') {
                      if (idx === correctIdx)        cls += ' correct';
                      else if (selected === idx)     cls += ' wrong';
                    }
                    return (
                      <button
                        key={idx}
                        className={cls}
                        onClick={() => answer(idx)}
                        disabled={phase !== 'question' || selected !== null || hiddenByFifty.includes(idx)}
                      >
                        <span className="opt-letter">{['A', 'B', 'C', 'D'][idx]}</span>
                        <span className="opt-text">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {/* --- Power-ups --- */}
                {me && (
                  <div className="powerups">
                    <button
                      className="pu"
                      onClick={() => usePower('fifty')}
                      disabled={phase !== 'question' || selected !== null}
                      title="Elimina 2 respuestas incorrectas"
                    >
                      <span className="pu-icon">½</span>
                      <span className="pu-label">50/50</span>
                    </button>
                    <button
                      className="pu"
                      onClick={() => usePower('time')}
                      disabled={phase !== 'question' || selected !== null}
                      title="+5 segundos"
                    >
                      <span className="pu-icon">⏰</span>
                      <span className="pu-label">+ Tiempo</span>
                    </button>
                    <button
                      className={`pu ${doubleArmed ? 'armed' : ''}`}
                      onClick={() => usePower('double')}
                      disabled={phase !== 'question' || selected !== null}
                      title="Si aciertas, ganas el doble"
                    >
                      <span className="pu-icon">×2</span>
                      <span className="pu-label">Doble</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="loading">Cargando pregunta...</div>
            )}
          </section>

          {/* --- Scoreboard en vivo --- */}
          <section className="card scoreboard">
            <h3 className="card-title">📊 Marcador en vivo</h3>
            <ul className="score-list">
              {sortedPlayers.map((p, i) => (
                <li key={p.socketId} className={`score-row ${p.username === myUsername ? 'me' : ''}`}>
                  <span className="rank">#{i + 1}</span>
                  <span className="who">
                    {p.username}
                    {p.hasAnswered && phase === 'question' && <span className="answered">✓</span>}
                  </span>
                  <span className="pts">{p.score}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="game-right">
          <Chat socket={socket} myUsername={myUsername} />
        </div>
      </main>
    </div>
  );
}
