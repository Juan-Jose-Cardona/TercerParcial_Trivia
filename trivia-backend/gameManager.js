// 
//  GESTOR DEL JUEGO - gameManager.js
// 
// Este módulo encapsula TODA la lógica del juego (salas, rondas, puntajes).
// Lo separamos de server.js para que el archivo principal sea más legible:
// server.js → maneja la red (Socket.IO), gameManager.js → maneja las reglas.
//
// FLUJO BÁSICO DE UNA PARTIDA:
//   1. Alguien crea una sala → se genera un código de 6 caracteres.
//   2. Otros entran usando ese código.
//   3. El host pulsa "Iniciar partida" → se eligen N preguntas aleatorias.
//   4. Por cada pregunta:
//        - Se envía a todos los jugadores.
//        - Cuentan X segundos para responder.
//        - Al terminar el tiempo (o cuando todos contestaron), se muestra
//          la respuesta correcta y el scoreboard actualizado.
//   5. Al acabar las preguntas → se muestra el ranking final.
// 

const { getRandomQuestions } = require('./questions');

// 
// Configuración del juego (constantes para no perderlas en el código)
// 
const ROOM_CODE_LENGTH      = 6;     // longitud del código de sala
const QUESTIONS_PER_GAME    = 10;    // cuántas preguntas tiene una partida
const SECONDS_PER_QUESTION  = 15;    // tiempo para contestar
const SECONDS_BETWEEN       = 4;     // pausa entre preguntas (para ver el resultado)
const POINTS_BASE           = 100;   // puntos base por acertar
const POINTS_TIME_BONUS_MAX = 50;    // bonus máximo por contestar rápido

// 
// Estructuras de datos principales
// 
// rooms = { 'ABC123': { ...estadoDeLaSala } }
const rooms = {};

// historial de partidas terminadas (en memoria, no BD)
// cada entrada: { roomCode, category, winner, scores, finishedAt }
const matchHistory = [];

// 
// Generar código aleatorio para la sala (sin caracteres confusos como 0/O, 1/I)
// 
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms[code]); // por si justo se repite, generar de nuevo
  return code;
}

// 
// createRoom(hostSocketId, hostUsername, category)
// Crea una nueva sala con un host, devuelve el código.
// 
function createRoom(hostSocketId, hostUsername, category = 'general') {
  const code = generateRoomCode();

  rooms[code] = {
    code,
    category,                  // categoría escogida para esta partida
    hostId: hostSocketId,      // socket.id del host (quien puede iniciar)
    players: {},               // { socketId: { username, score, powerUps, ... } }
    chatMessages: [],          // historial de chat de la sala
    status: 'waiting',         // 'waiting' | 'playing' | 'finished'
    currentQuestionIdx: 0,     // índice de la pregunta actual
    questions: [],             // preguntas elegidas al iniciar
    answersThisRound: {},      // { socketId: { optionIdx, timeLeft } }
    questionStartTime: 0,      // timestamp cuando empezó la pregunta (para el bonus)
    timer: null                // referencia al setTimeout actual
  };

  // El host también es un jugador
  addPlayer(code, hostSocketId, hostUsername);
  return code;
}

// 
// addPlayer(code, socketId, username)
// Agrega un jugador a una sala. Devuelve true si pudo, false si no.
// 
function addPlayer(code, socketId, username) {
  const room = rooms[code];
  if (!room) return { ok: false, reason: 'La sala no existe' };
  if (room.status !== 'waiting') return { ok: false, reason: 'La partida ya empezó' };
  if (Object.keys(room.players).length >= 8) return { ok: false, reason: 'Sala llena (máximo 8)' };

  // Si el username ya está en la sala (puede pasar al reconectar), lo aceptamos pero
  // el nuevo socketId reemplaza al anterior. Para simplificar, exigimos único:
  const taken = Object.values(room.players).some(p => p.username.toLowerCase() === username.toLowerCase());
  if (taken) return { ok: false, reason: 'Ese nombre ya está usado en esta sala' };

  room.players[socketId] = {
    socketId,
    username,
    score: 0,
    // Cada jugador empieza con 1 uso de cada power-up
    powerUps: { fifty: 1, time: 1, double: 1 },
    // doubleActive = la próxima respuesta correcta vale el doble
    doubleActive: false,
    // hasAnswered = ya contestó la pregunta actual (para el "respuestas en vivo")
    hasAnswered: false
  };
  return { ok: true };
}

// 
// removePlayer(socketId)
// Saca a un jugador de la sala donde esté. Si era el host, le pasamos
// el host a otro jugador (el primero que quede). Si queda vacía, la borramos.
// Devuelve el código de la sala afectada (o null).
// 
function removePlayer(socketId) {
  for (const code in rooms) {
    const room = rooms[code];
    if (room.players[socketId]) {
      delete room.players[socketId];

      const remaining = Object.keys(room.players);
      if (remaining.length === 0) {
        // limpieza si la sala quedó vacía
        if (room.timer) clearTimeout(room.timer);
        delete rooms[code];
        return { code, deleted: true };
      }

      // si se fue el host, lo pasamos al primer jugador restante
      if (room.hostId === socketId) {
        room.hostId = remaining[0];
      }
      return { code, deleted: false };
    }
  }
  return null;
}

// 
// listPlayers(code) → array público (sin info sensible) para enviar al frontend
// 
function listPlayers(code) {
  const room = rooms[code];
  if (!room) return [];
  return Object.values(room.players).map(p => ({
    socketId: p.socketId,
    username: p.username,
    score: p.score,
    isHost: p.socketId === room.hostId,
    hasAnswered: p.hasAnswered
  }));
}

// 
// startGame(code)
// Prepara las preguntas y devuelve el estado inicial.
// 
function startGame(code) {
  const room = rooms[code];
  if (!room) return null;
  room.status = 'playing';
  room.currentQuestionIdx = 0;
  room.questions = getRandomQuestions(room.category, QUESTIONS_PER_GAME);
  // resetear puntajes y power-ups por si reiniciaron
  for (const p of Object.values(room.players)) {
    p.score = 0;
    p.powerUps = { fifty: 1, time: 1, double: 1 };
    p.doubleActive = false;
    p.hasAnswered = false;
  }
  return room;
}

// 
// getQuestionForClients(room)
// Devuelve la pregunta actual SIN la respuesta correcta (no queremos
// que el cliente "haga trampa" leyendo la respuesta en el payload).
// 
function getQuestionForClients(room) {
  const q = room.questions[room.currentQuestionIdx];
  return {
    index: room.currentQuestionIdx,
    total: room.questions.length,
    question: q.question,
    options: q.options,
    secondsPerQuestion: SECONDS_PER_QUESTION
  };
}

// 
// registerAnswer(code, socketId, optionIdx, timeLeft)
// Procesa la respuesta de UN jugador. NO calcula puntos aún si optionIdx
// es null (el jugador no contestó). Calcula puntos sólo si acertó.
// 
function registerAnswer(code, socketId, optionIdx, timeLeft) {
  const room = rooms[code];
  if (!room || room.status !== 'playing') return;

  const player = room.players[socketId];
  if (!player || player.hasAnswered) return; // no se puede contestar dos veces

  const q = room.questions[room.currentQuestionIdx];
  const correct = optionIdx === q.correct;

  let points = 0;
  if (correct) {
    // Bonus por velocidad: más puntos si quedaba más tiempo.
    // Si quedan SECONDS_PER_QUESTION segundos → bonus completo (50).
    // Si queda 0 → bonus 0.
    const ratio = Math.max(0, Math.min(1, timeLeft / SECONDS_PER_QUESTION));
    const timeBonus = Math.round(POINTS_TIME_BONUS_MAX * ratio);
    points = POINTS_BASE + timeBonus;
    if (player.doubleActive) {
      points *= 2;
      player.doubleActive = false; // se consume tras una pregunta acertada
    }
    player.score += points;
  } else {
    // Si tenía el power-up "doble puntos" activo y FALLÓ, se gasta igual
    if (player.doubleActive) player.doubleActive = false;
  }

  player.hasAnswered = true;
  room.answersThisRound[socketId] = { optionIdx, correct, points };
  return { correct, points };
}

// 
// usePowerUp(code, socketId, type)
// Aplica un power-up. Devuelve el resultado para que el server lo informe.
//   - 'fifty'  → 50/50: elimina dos respuestas incorrectas (las marca para que el front las "tache")
//   - 'time'   → +5 segundos al cronómetro propio (el front lo aplica visualmente)
//   - 'double' → la próxima respuesta correcta vale el doble
// 
function usePowerUp(code, socketId, type) {
  const room = rooms[code];
  if (!room) return null;
  const player = room.players[socketId];
  if (!player) return null;
  if (!player.powerUps[type] || player.powerUps[type] <= 0) {
    return { ok: false, reason: 'Sin usos disponibles' };
  }
  if (player.hasAnswered) return { ok: false, reason: 'Ya respondiste' };

  player.powerUps[type] -= 1;

  if (type === 'fifty') {
    // Calculamos qué 2 índices INCORRECTOS ocultar.
    const q = room.questions[room.currentQuestionIdx];
    const wrongs = [0, 1, 2, 3].filter(i => i !== q.correct);
    // Mezclamos y tomamos los dos primeros: dejamos visible 1 incorrecta + la correcta.
    const shuffled = wrongs.sort(() => Math.random() - 0.5);
    return { ok: true, type, hide: shuffled.slice(0, 2) };
  }

  if (type === 'time') {
    return { ok: true, type, extraSeconds: 5 };
  }

  if (type === 'double') {
    player.doubleActive = true;
    return { ok: true, type };
  }

  return { ok: false, reason: 'Power-up desconocido' };
}

// 
// nextQuestionOrEnd(code)
// Avanza al siguiente índice. Si ya no hay más preguntas, marca la
// partida como terminada y guarda el resultado en el historial.
// 
function nextQuestionOrEnd(code) {
  const room = rooms[code];
  if (!room) return null;

  room.currentQuestionIdx++;
  // limpiamos info de la ronda
  room.answersThisRound = {};
  for (const p of Object.values(room.players)) p.hasAnswered = false;

  if (room.currentQuestionIdx >= room.questions.length) {
    // se acabó la partida
    room.status = 'finished';

    // Calculamos el ranking final
    const finalRanking = Object.values(room.players)
      .map(p => ({ username: p.username, score: p.score }))
      .sort((a, b) => b.score - a.score);

    // Guardar en historial (limitado a 50 entradas para no inflar memoria)
    matchHistory.unshift({
      roomCode: code,
      category: room.category,
      winner: finalRanking[0]?.username || '—',
      scores: finalRanking,
      finishedAt: new Date().toISOString()
    });
    if (matchHistory.length > 50) matchHistory.length = 50;

    return { finished: true, ranking: finalRanking };
  }

  return { finished: false };
}

// 
// addChatMessage(code, username, text)
// Guarda un mensaje en el chat de la sala (máximo 50 mensajes).
// 
function addChatMessage(code, username, text) {
  const room = rooms[code];
  if (!room) return null;
  const msg = {
    id: Date.now(),
    username,
    text,
    timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
  };
  room.chatMessages.push(msg);
  if (room.chatMessages.length > 50) room.chatMessages.shift();
  return msg;
}

// 
// Helpers públicos
// 
function getRoom(code) { return rooms[code]; }
function getCorrectAnswer(room) { return room.questions[room.currentQuestionIdx].correct; }
function getMatchHistory(limit = 10) { return matchHistory.slice(0, limit); }

module.exports = {
  createRoom,
  addPlayer,
  removePlayer,
  listPlayers,
  startGame,
  getQuestionForClients,
  registerAnswer,
  usePowerUp,
  nextQuestionOrEnd,
  addChatMessage,
  getRoom,
  getCorrectAnswer,
  getMatchHistory,
  SECONDS_PER_QUESTION,
  SECONDS_BETWEEN
};
