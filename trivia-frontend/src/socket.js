// 
//  CLIENTE SOCKET.IO - socket.js
// 
// Un único socket compartido para toda la app. Como en el proyecto de
// referencia SOCKETS, lo creamos FUERA del componente para que NO se
// re-cree en cada render (eso causaría reconexiones constantes).
//
// El socket se conecta de forma "perezosa": no inicia hasta que llamamos
// `connectSocket(token)`. Esto nos permite esperar a que el usuario haga
// login para conectar con el JWT correcto.
// 

import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:3001';

let socket = null;

// connectSocket(token) → crea el socket pasando el JWT en el handshake.
// El servidor (server.js, io.use middleware) leerá ese token para
// autenticar antes de aceptar la conexión.
export function connectSocket(token) {
  if (socket && socket.connected) return socket;
  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: true,
    transports: ['websocket', 'polling']
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket() {
  return socket;
}

export { SOCKET_URL };
