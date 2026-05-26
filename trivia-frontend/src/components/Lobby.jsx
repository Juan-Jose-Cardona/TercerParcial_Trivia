// 
//  LOBBY - components/Lobby.jsx
// 
// Pantalla principal tras el login. Permite:
//   - Crear una sala eligiendo categoría.
//   - Unirse a una sala existente con código.
//   - Ver el historial de partidas terminadas (fetch a /api/history).
//   - Cerrar sesión.
// 

import { useEffect, useState } from 'react';
import { sounds } from '../sounds';

const API_URL = 'http://localhost:3001';

export default function Lobby({ username, onCreate, onJoin, onLogout }) {
  const [categories, setCategories] = useState({});
  const [selectedCat, setSelectedCat] = useState('general');
  const [joinCode, setJoinCode] = useState('');
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  // Al montar, cargamos categorías y el historial.
  // Lo hacemos por HTTP normal porque son datos estáticos / de sólo lectura.
  useEffect(() => {
    fetch(`${API_URL}/api/categories`).then(r => r.json()).then(setCategories);
    refreshHistory();
  }, []);

  function refreshHistory() {
    fetch(`${API_URL}/api/history`).then(r => r.json()).then(setHistory);
  }

  function handleCreate() {
    sounds.click();
    onCreate(selectedCat);
  }

  function handleJoin(e) {
    e.preventDefault();
    setError('');
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) { setError('Código inválido'); return; }
    sounds.click();
    onJoin(code, (err) => {
      if (err) setError(err);
    });
  }

  return (
    <div className="lobby-wrap">
      <header className="topbar">
        <div className="brand-inline">
          <div className="brand-mark sm">?</div>
          <span className="brand-name sm">Trivia Battle</span>
        </div>
        <div className="topbar-right">
          <span className="user-chip">👤 {username}</span>
          <button className="btn ghost sm" onClick={() => { sounds.click(); onLogout(); }}>Salir</button>
        </div>
      </header>

      <main className="lobby-main">
        {/*  Crear sala  */}
        <section className="card big">
          <h2 className="card-title">🎮 Crear sala</h2>
          <p className="card-sub">Elige una categoría y comparte el código con tus amigos.</p>
          <div className="cat-grid">
            {Object.entries(categories).map(([key, info]) => (
              <button
                key={key}
                className={`cat-card ${selectedCat === key ? 'selected' : ''}`}
                onClick={() => { setSelectedCat(key); sounds.click(); }}
              >
                <div className="cat-emoji">{info.emoji}</div>
                <div className="cat-label">{info.label}</div>
              </button>
            ))}
            <button
              className={`cat-card ${selectedCat === 'mix' ? 'selected' : ''}`}
              onClick={() => { setSelectedCat('mix'); sounds.click(); }}
            >
              <div className="cat-emoji">🎲</div>
              <div className="cat-label">Mix (todas)</div>
            </button>
          </div>
          <button className="btn primary big" onClick={handleCreate}>
            Crear sala
          </button>
        </section>

        <div className="lobby-side">
          {/*  Unirse a sala  */}
          <section className="card">
            <h2 className="card-title">🔗 Unirse a una sala</h2>
            <p className="card-sub">¿Tienes un código? Escríbelo abajo.</p>
            <form onSubmit={handleJoin} className="join-form">
              <input
                type="text"
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Ej: AB12CD"
                maxLength={8}
                className="join-input"
              />
              <button type="submit" className="btn primary">Entrar</button>
            </form>
            {error && <div className="error-box">{error}</div>}
          </section>

          {/*  Historial  */}
          <section className="card">
            <div className="row-between">
              <h2 className="card-title">📜 Últimas partidas</h2>
              <button className="btn ghost sm" onClick={() => { refreshHistory(); sounds.click(); }}>↻</button>
            </div>
            {history.length === 0
              ? <p className="card-sub">Todavía no hay partidas registradas.</p>
              : <ul className="history-list">
                  {history.slice(0, 6).map((h, i) => (
                    <li key={i} className="history-item">
                      <div>
                        <strong>🏆 {h.winner}</strong>
                        <span className="history-sub">{h.category} · sala {h.roomCode}</span>
                      </div>
                      <span className="history-score">
                        {h.scores[0]?.score ?? 0} pts
                      </span>
                    </li>
                  ))}
                </ul>
            }
          </section>
        </div>
      </main>
    </div>
  );
}
