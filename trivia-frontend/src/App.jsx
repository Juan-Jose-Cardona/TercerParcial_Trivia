// 
//  APP PRINCIPAL - App.jsx
// 
// Como en el proyecto SOCKETS de referencia, NO usamos un router.
// Manejamos un único estado `screen` que vale: 'login' | 'lobby' | 'room' | 'game'.
// Según ese estado, renderizamos un componente u otro.
//
// La conexión Socket.IO se crea UNA sola vez (cuando el usuario hace login),
// se reutiliza para todas las pantallas y se cierra en el logout.
// 

import { useEffect, useState, useRef } from 'react';
import Login from './components/Login';
import Lobby from './components/Lobby';
import Room  from './components/Room';
import Game  from './components/Game';
import { connectSocket, disconnectSocket } from './socket';
import { sounds, setMuted, isMuted } from './sounds';

export default function App() {
  // Sesión: token JWT + nombre de usuario. La guardamos en localStorage
  // para que al recargar la página, no haya que loguear de nuevo.
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('trivia_token');
    const username = localStorage.getItem('trivia_username');
    return token && username ? { token, username } : null;
  });

  // Pantalla actual
  const [screen, setScreen] = useState(auth ? 'lobby' : 'login');
  const [room, setRoom]     = useState(null);     // estado de la sala (con players[])
  const [muted, setMutedUI] = useState(isMuted());

  const socketRef = useRef(null);

  // 
  // Cuando tenemos auth, conectamos el socket. Registramos un único
  // listener para 'room-update' que mantiene el estado de la sala
  // sincronizado independientemente de la pantalla.
  // 
  useEffect(() => {
    if (!auth) return;
    const s = connectSocket(auth.token);
    socketRef.current = s;

    const onRoomUpdate = (data) => {
      setRoom(data);
      // Si llega un update y la pantalla aún era lobby, pasamos a room
      // (esto pasa cuando creamos o nos unimos a una sala).
      if (data.status === 'waiting') setScreen('room');
    };
    const onGameStarted = () => setScreen('game');
    const onConnectError = (err) => {
      // Si el token es inválido o expiró, forzamos logout
      console.warn('Socket connect error:', err.message);
      if (String(err.message).includes('autorizado')) handleLogout();
    };

    s.on('room-update', onRoomUpdate);
    s.on('game-started', onGameStarted);
    s.on('connect_error', onConnectError);

    return () => {
      s.off('room-update', onRoomUpdate);
      s.off('game-started', onGameStarted);
      s.off('connect_error', onConnectError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth]);

  // 
  // Acciones
  // 
  function handleAuth({ token, username }) {
    localStorage.setItem('trivia_token', token);
    localStorage.setItem('trivia_username', username);
    setAuth({ token, username });
    setScreen('lobby');
  }

  function handleLogout() {
    localStorage.removeItem('trivia_token');
    localStorage.removeItem('trivia_username');
    disconnectSocket();
    setAuth(null);
    setRoom(null);
    setScreen('login');
  }

  function handleCreateRoom(category) {
    socketRef.current.emit('create-room', { category }, (res) => {
      if (!res.ok) alert(res.reason || 'No se pudo crear la sala');
      // si OK, el listener 'room-update' nos llevará a 'room'
    });
  }

  function handleJoinRoom(code, onError) {
    socketRef.current.emit('join-room', { code }, (res) => {
      if (!res.ok) {
        if (onError) onError(res.reason || 'No se pudo unir');
      }
    });
  }

  function handleLeaveRoom() {
    socketRef.current?.emit('leave-room');
    setRoom(null);
    setScreen('lobby');
  }

  function handleBackToLobby() {
    socketRef.current?.emit('leave-room');
    setRoom(null);
    setScreen('lobby');
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    setMutedUI(next);
    if (!next) sounds.click();
  }

  // 
  // Render según pantalla
  // 
  return (
    <>
      {/* Botón flotante para silenciar el audio en cualquier pantalla */}
      <button className="mute-fab" onClick={toggleMute} title={muted ? 'Activar sonido' : 'Silenciar'}>
        {muted ? '🔇' : '🔊'}
      </button>

      {screen === 'login' && <Login onAuth={handleAuth} />}

      {screen === 'lobby' && auth && (
        <Lobby
          username={auth.username}
          onCreate={handleCreateRoom}
          onJoin={handleJoinRoom}
          onLogout={handleLogout}
        />
      )}

      {screen === 'room' && room && (
        <Room
          socket={socketRef.current}
          room={room}
          myUsername={auth.username}
          onLeave={handleLeaveRoom}
        />
      )}

      {screen === 'game' && room && (
        <Game
          socket={socketRef.current}
          players={room.players}
          myUsername={auth.username}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </>
  );
}
