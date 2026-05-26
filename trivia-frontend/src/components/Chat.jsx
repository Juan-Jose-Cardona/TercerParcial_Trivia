// 
//  CHAT - components/Chat.jsx
// 
// Chat de la sala. Se usa tanto en la sala de espera (Room) como
// durante el juego (Game). Recibe el socket por props para no tener
// que crearlo de nuevo: así un solo socket maneja TODO.
// 

import { useEffect, useRef, useState } from 'react';
import { sounds } from '../sounds';

export default function Chat({ socket, myUsername }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  // Listeners para los eventos del backend:
  //  - 'chat-history' llega cuando entras a la sala (mensajes previos).
  //  - 'chat-message' llega cada vez que alguien (incluido tú) manda uno.
  useEffect(() => {
    if (!socket) return;
    const onHistory = (history) => setMessages(history || []);
    const onMessage = (msg) => {
      setMessages(prev => [...prev, msg]);
      if (msg.username !== myUsername) sounds.click();
    };
    socket.on('chat-history', onHistory);
    socket.on('chat-message', onMessage);
    return () => {
      socket.off('chat-history', onHistory);
      socket.off('chat-message', onMessage);
    };
  }, [socket, myUsername]);

  // Auto-scroll al último mensaje
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function send(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !socket) return;
    socket.emit('chat-message', { text: trimmed });
    setText('');
  }

  return (
    <div className="chat">
      <div className="chat-header">💬 Chat de la sala</div>
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">Aún no hay mensajes. ¡Saluda!</div>
        )}
        {messages.map(m => (
          <div
            key={m.id}
            className={`chat-msg ${m.username === myUsername ? 'mine' : ''}`}
          >
            <div className="chat-meta">
              <span className="chat-user">{m.username}</span>
              <span className="chat-time">{m.timestamp}</span>
            </div>
            <div className="chat-text">{m.text}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="chat-input-row">
        <input
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Escribe un mensaje..."
          maxLength={200}
        />
        <button type="submit" className="btn primary sm">Enviar</button>
      </form>
    </div>
  );
}
