// 
//  AUTENTICACIÓN - auth.js
// 
// Sistema de Login MUY simple usando JWT (JSON Web Tokens).
//
//
// El JWT que generamos contiene { username } y se firma con SECRET_KEY.
// El cliente lo guarda en localStorage y lo manda al conectar el socket
// para que el server pueda confiar en "eres quien dices ser".
// 

const jwt = require('jsonwebtoken');

// esta clave va en una variable de entorno (.env).
// La dejamos aquí para que el código sea fácil de leer y correr.
const SECRET_KEY = 'trivia-secret-key-cambia-esto-en-produccion';
const TOKEN_EXPIRATION = '24h';

// "Base de datos" de usuarios en memoria.
// Estructura: { 'username': { username, password } }
// La contraseña la guardamos en TEXTO PLANO porque es educativo.
// En producción se usaría bcrypt. Lo dejamos así por simplicidad.
const users = {};

// ----------------------------------------------------------------
// register(username, password)
// Crea un usuario nuevo si no existe.
// ----------------------------------------------------------------
function register(username, password) {
  if (!username || !password) {
    return { ok: false, error: 'Usuario y contraseña son obligatorios' };
  }
  if (username.length < 3) {
    return { ok: false, error: 'El usuario debe tener al menos 3 caracteres' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'La contraseña debe tener al menos 4 caracteres' };
  }
  if (users[username.toLowerCase()]) {
    return { ok: false, error: 'Ese usuario ya existe' };
  }

  users[username.toLowerCase()] = { username, password };
  const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: TOKEN_EXPIRATION });
  return { ok: true, token, username };
}

// ----------------------------------------------------------------
// login(username, password)
// Verifica las credenciales y devuelve un token.
// ----------------------------------------------------------------
function login(username, password) {
  if (!username || !password) {
    return { ok: false, error: 'Usuario y contraseña son obligatorios' };
  }
  const user = users[username.toLowerCase()];
  if (!user || user.password !== password) {
    return { ok: false, error: 'Usuario o contraseña incorrectos' };
  }
  const token = jwt.sign({ username: user.username }, SECRET_KEY, { expiresIn: TOKEN_EXPIRATION });
  return { ok: true, token, username: user.username };
}

// ----------------------------------------------------------------
// verifyToken(token)
// Comprueba si un token es válido. Devuelve el payload o null.
// La usamos al conectar el socket: si el token no es válido, no le
// permitimos jugar.
// ----------------------------------------------------------------
function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET_KEY);
  } catch (err) {
    return null;
  }
}

module.exports = { register, login, verifyToken };
