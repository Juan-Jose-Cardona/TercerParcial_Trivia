// 
//  PANTALLA DE LOGIN - components/Login.jsx
// 
// Muestra dos modos: login y registro. Al tener éxito, llama a `onAuth`
// con { token, username } para que App.jsx guarde la sesión y avance.
//
// NO usamos un router (react-router) porque el proyecto es pequeño:
// con un estado `screen` en App.jsx alcanza, igual que en el proyecto
// SOCKETS de referencia.
// 

import { useState } from 'react';
import { sounds } from '../sounds';

const API_URL = 'http://localhost:3001';

export default function Login({ onAuth }) {
  const [mode, setMode]         = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || 'Error');
        sounds.wrong();
      } else {
        sounds.correct();
        onAuth(data);
      }
    } catch (err) {
      setError('No se pudo conectar al servidor. ¿Está corriendo el backend?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-mark">?</div>
          <h1 className="brand-name">Trivia Battle</h1>
          <p className="brand-tag">Multijugador en tiempo real</p>
        </div>

        <div className="tabs">
          <button
            className={`tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setError(''); sounds.click(); }}
          >Iniciar sesión</button>
          <button
            className={`tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => { setMode('register'); setError(''); sounds.click(); }}
          >Crear cuenta</button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label className="field">
            <span>Usuario</span>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoFocus
              required
              minLength={3}
              maxLength={20}
              placeholder="Ej: triviamaster"
            />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={4}
              placeholder="Mínimo 4 caracteres"
            />
          </label>

          {error && <div className="error-box">{error}</div>}

          <button type="submit" className="btn primary big" disabled={loading}>
            {loading ? '...' : (mode === 'login' ? 'Entrar' : 'Registrarme')}
          </button>
        </form>

        <p className="hint">
          {mode === 'login'
            ? '¿Aún no tienes cuenta? Pulsa "Crear cuenta".'
            : 'Tu cuenta queda guardada mientras el servidor esté arriba.'}
        </p>
      </div>
    </div>
  );
}
