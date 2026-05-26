// 
//  SERVIDOR PRINCIPAL - server.js
// 
// Este archivo es la "puerta" del backend. Hace 3 cosas:
//   1. Levanta un servidor HTTP con Express → expone /api/register y /api/login.
//   2. Levanta un servidor Socket.IO sobre el mismo HTTP → toda la lógica
//      en tiempo real (salas, preguntas, chat, power-ups, scoreboard) pasa por aquí.
//   3. Pega los módulos auth.js + gameManager.js + questions.js.
//
// Si lo comparas con el server.js del proyecto SOCKETS de referencia, la
// estructura es la misma: importar, configurar, registrar eventos, arrancar.
// 

const express  = require('express');
const http     = require('http');
const cors     = require('cors');
const socketIO = require('socket.io');

const auth          = require('./auth');
const game          = require('./gameManager');
const { CATEGORY_LABELS } = require('./questions');

const PORT = process.env.PORT || 3001;

// 
// Express básico
// 
const app    = express();
const server = http.createServer(app);
const io     = socketIO(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

// 
// Rutas HTTP (sólo para auth y datos estáticos del juego)
// 
app.get('/api/health', (req, res) => res.json({ ok: true, time: Date.now() }));

// Listado de categorías disponibles (lo consume el frontend al mostrar el lobby)
app.get('/api/categories', (req, res) => {
  res.json(CATEGORY_LABELS);
});

// Historial de partidas terminadas
app.get('/api/history', (req, res) => {
  res.json(game.getMatchHistory(20));
});

// Registro
app.post('/api/register', (req, res) => {
  const { username, password } = req.body || {};
  const result = auth.register(username, password);
  if (!result.ok) return res.status(400).json(result);
  res.json(result);
});

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = auth.login(username, password);
  if (!result.ok) return res.status(401).json(result);
  res.json(result);
});

// 
// SOCKET.IO — Middleware de autenticación
// 
// Antes de aceptar conexiones, verificamos el JWT que el cliente manda
// en el "handshake" (socket.handshake.auth.token). Si no es válido,
// rechazamos la conexión. Esto evita que cualquiera conecte sin login.
// 
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('No autorizado: falta token'));
  const payload = auth.verifyToken(token);
  if (!payload) return next(new Error('No autorizado: token inválido'));
  // Guardamos el username en el socket para usarlo después sin volver a verificar
  socket.data.username = payload.username;
  next();
});

// 
// SOCKET.IO — Eventos del juego
// 
io.on('connection', (socket) => {
  const username = socket.data.username;
  console.log(`  Conectado: ${username} (${socket.id})`);

  // 
  // create-room: crear una sala nueva y unirse a ella como host
  // 
  socket.on('create-room', ({ category }, ack) => {
    const code = game.createRoom(socket.id, username, category || 'general');
    socket.join(code);
    socket.data.roomCode = code;
    if (ack) ack({ ok: true, code });
    // Avisar al solo host con el estado actual
    io.to(code).emit('room-update', {
      code,
      category,
      status: 'waiting',
      players: game.listPlayers(code)
    });
    console.log(`   ${username} creó la sala ${code} (${category})`);
  });

  // 
  // join-room: unirse a una sala existente con un código
  // 
  socket.on('join-room', ({ code }, ack) => {
    code = (code || '').toUpperCase();
    const result = game.addPlayer(code, socket.id, username);
    if (!result.ok) {
      if (ack) ack(result);
      return;
    }
    socket.join(code);
    socket.data.roomCode = code;
    const room = game.getRoom(code);

    if (ack) ack({ ok: true, code, category: room.category });

    // Enviar a TODOS los de la sala el estado actualizado
    io.to(code).emit('room-update', {
      code,
      category: room.category,
      status: room.status,
      players: game.listPlayers(code)
    });

    // Mandar el historial de chat al jugador recién entrado
    socket.emit('chat-history', room.chatMessages);

    console.log(`   ${username} se unió a la sala ${code}`);
  });

  // 
  // start-game: SOLO el host puede iniciar
  // 
  socket.on('start-game', () => {
    const code = socket.data.roomCode;
    const room = game.getRoom(code);
    if (!room) return;
    if (room.hostId !== socket.id) return; // no eres el host
    if (Object.keys(room.players).length < 1) return; // necesita al menos 1 (puedes subirlo a 2)

    game.startGame(code);
    io.to(code).emit('game-started', { totalQuestions: room.questions.length });
    sendNextQuestion(code);
  });

  // 
  // submit-answer: el jugador eligió una opción
  // 
  socket.on('submit-answer', ({ optionIdx, timeLeft }) => {
    const code = socket.data.roomCode;
    const room = game.getRoom(code);
    if (!room || room.status !== 'playing') return;

    game.registerAnswer(code, socket.id, optionIdx, timeLeft);

    // "Respuestas en vivo": le decimos a todos quiénes ya contestaron
    // (pero NO qué contestaron, para no dar pistas).
    io.to(code).emit('players-progress', {
      players: game.listPlayers(code)
    });

    // Si TODOS ya contestaron, podemos cortar el timer y mostrar resultado ya
    const allAnswered = Object.values(room.players).every(p => p.hasAnswered);
    if (allAnswered) {
      if (room.timer) clearTimeout(room.timer);
      revealAndAdvance(code);
    }
  });

  // 
  // use-power-up: el jugador activa un power-up
  // 
  socket.on('use-power-up', ({ type }, ack) => {
    const code = socket.data.roomCode;
    const result = game.usePowerUp(code, socket.id, type);
    if (ack) ack(result);
  });

  // 
  // chat-message: enviar mensaje al chat de la sala
  // 
  socket.on('chat-message', ({ text }) => {
    const code = socket.data.roomCode;
    if (!code || !text) return;
    const trimmed = String(text).slice(0, 200).trim();
    if (!trimmed) return;
    const msg = game.addChatMessage(code, username, trimmed);
    io.to(code).emit('chat-message', msg);
  });

  // 
  // leave-room: salir voluntariamente de la sala
  // 
  socket.on('leave-room', () => {
    handleLeave(socket);
  });

  // 
  // disconnect: el navegador cerró o se cayó la conexión
  // 
  socket.on('disconnect', () => {
    handleLeave(socket);
    console.log(`  Desconectado: ${username} (${socket.id})`);
  });
});

// 
// Helpers que el servidor usa internamente
// 

// Envía la siguiente pregunta y arranca el cronómetro del servidor.
// El servidor es la "verdad" del tiempo: el cliente también cuenta para
// que se vea fluido, pero quien decide cuándo acaba es el server.
function sendNextQuestion(code) {
  const room = game.getRoom(code);
  if (!room || room.status !== 'playing') return;

  room.questionStartTime = Date.now();
  const payload = game.getQuestionForClients(room);
  io.to(code).emit('new-question', payload);
  io.to(code).emit('players-progress', { players: game.listPlayers(code) });

  // setTimeout fijo: cuando se acabe el tiempo, revelamos la respuesta y avanzamos
  room.timer = setTimeout(() => {
    revealAndAdvance(code);
  }, game.SECONDS_PER_QUESTION * 1000);
}

// Revela la respuesta correcta, espera un poquito para que la gente vea
// el resultado, y luego o lanza la siguiente pregunta o termina la partida.
function revealAndAdvance(code) {
  const room = game.getRoom(code);
  if (!room) return;

  const correctIdx = game.getCorrectAnswer(room);
  io.to(code).emit('question-result', {
    correctIdx,
    answers: room.answersThisRound,        // quién contestó qué
    players: game.listPlayers(code)        // scoreboard actualizado
  });

  // Pausa entre preguntas
  setTimeout(() => {
    const next = game.nextQuestionOrEnd(code);
    if (!next) return;
    if (next.finished) {
      io.to(code).emit('game-over', { ranking: next.ranking });
      // dejamos la sala en estado 'finished'; el host puede volver al lobby si quiere
    } else {
      sendNextQuestion(code);
    }
  }, game.SECONDS_BETWEEN * 1000);
}

// Lógica común para "salir de la sala" (botón leave o disconnect)
function handleLeave(socket) {
  const result = game.removePlayer(socket.id);
  if (!result) return;
  const { code, deleted } = result;
  socket.leave(code);
  socket.data.roomCode = null;
  if (deleted) return; // sala eliminada, no hay a quién avisar

  const room = game.getRoom(code);
  io.to(code).emit('room-update', {
    code,
    category: room.category,
    status: room.status,
    players: game.listPlayers(code)
  });
}

// 
// Arranque
// 
server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║   Trivia Server escuchando en puerto ${PORT}  
║   http://localhost:${PORT}                  
╚══════════════════════════════════════════╝
  `);
});
