
README TRIVIA BATTLE - Victor Manuel Pedroza y Juan José Cardona

1 INTRODUCCION

Trivia Battle es una plataforma multijugador en tiempo real desarrollada con React y Socket IO.

Los jugadores pueden crear salas, unirse mediante un codigo, responder preguntas sincronizadas y competir por el mejor puntaje.

El proyecto funciona mediante comunicacion realtime usando WebSockets.

--------------------------------------------------

2 TECNOLOGIAS USADAS

Frontend
1 React
2 Vite
3 CSS

Backend
1 Node JS
2 Express
3 Socket IO
4 JWT

--------------------------------------------------

3 FUNCIONAMIENTO GENERAL

1 El usuario inicia sesion.
2 El frontend solicita un token JWT.
3 El backend valida el usuario.
4 El cliente conecta Socket IO usando el token.
5 El jugador crea o entra a una sala.
6 El servidor sincroniza preguntas y respuestas.
7 El servidor calcula puntos.
8 El ranking se actualiza en vivo.

--------------------------------------------------

4 ESTRUCTURA DEL PROYECTO

trivia backend
1 server js
2 gameManager js
3 auth js
4 questions js

trivia frontend
1 App jsx
2 Game jsx
3 Room jsx
4 Chat jsx
5 Login jsx
6 Lobby jsx
7 socket js
8 sounds js
9 index css

--------------------------------------------------

5 FUNCIONAMIENTO BACKEND

server js

1 Levanta Express.
2 Levanta Socket IO.
3 Registra eventos websocket.
4 Maneja autenticacion JWT.
5 Sincroniza eventos realtime.

gameManager js

1 Crea salas.
2 Agrega jugadores.
3 Maneja preguntas.
4 Calcula puntajes.
5 Controla temporizador.
6 Controla power ups.
7 Finaliza partidas.

auth js

1 Registra usuarios.
2 Genera JWT.
3 Verifica tokens.

questions js

1 Guarda preguntas.
2 Organiza categorias.
3 Selecciona preguntas aleatorias.

--------------------------------------------------

6 FUNCIONAMIENTO FRONTEND

App jsx

1 Controla pantallas.
2 Maneja estados globales.
3 Maneja conexion websocket.

Game jsx

1 Muestra preguntas.
2 Muestra temporizador.
3 Envia respuestas.
4 Muestra ranking realtime.
5 Controla popups.
6 Controla sonidos.

Room jsx

1 Muestra jugadores.
2 Muestra codigo sala.
3 Permite iniciar partida.
4 Muestra descripcion categoria.

Chat jsx

1 Envia mensajes.
2 Recibe mensajes realtime.
3 Actualiza historial chat.

Lobby jsx

1 Permite crear sala.
2 Permite entrar sala.
3 Muestra historial partidas.

socket js

1 Crea cliente websocket.
2 Mantiene conexion activa.

sounds js

1 Genera sonidos.
2 Controla efectos audio.

index css

1 Controla estilos.
2 Controla responsive.
3 Controla animaciones.

--------------------------------------------------

7 WEBSOCKETS

El proyecto usa Socket IO para mantener comunicacion realtime.

El servidor puede enviar informacion inmediatamente a todos los jugadores conectados.

Eventos principales

1 create room
2 join room
3 start game
4 submit answer
5 question result
6 game over
7 chat message

--------------------------------------------------

8 FUNCIONALIDADES

Funcionalidades obligatorias

1 Crear salas
2 Unirse mediante codigo
3 Ver jugadores conectados
4 Iniciar partida
5 Preguntas sincronizadas
6 Temporizador realtime
7 Respuestas en vivo
8 Scoreboard realtime
9 Ranking final

Funciones extra

1 Login JWT
2 Sonidos
3 Chat sala
4 Power ups
5 Historial partidas
6 Preguntas aleatorias

--------------------------------------------------

9 SISTEMA DE PUNTAJES

1 Respuesta correcta suma puntos.
2 Responder rapido entrega bonus.
3 Double points duplica puntaje.
4 Ranking cambia en tiempo real.

--------------------------------------------------

10 COMO EJECUTAR

Backend

cd trivia backend
npm install
npm start

Frontend

cd trivia frontend
npm install
npm run dev

Abrir navegador

http localhost 5173

--------------------------------------------------

11 CONCLUSION

El proyecto demuestra sincronizacion realtime usando Socket IO y React.

La aplicacion integra autenticacion JWT, sistema de salas, ranking realtime, chat y power ups usando arquitectura frontend backend separada.
