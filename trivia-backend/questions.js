// 
//  BANCO DE PREGUNTAS - questions.js
// 
// Aquí guardamos TODAS las preguntas del juego, organizadas por categoría.
//
// Estructura de cada pregunta:
//   {
//     question: "¿Texto de la pregunta?",
//     options: ["opción A", "opción B", "opción C", "opción D"],
//     correct: 0   // índice (0 a 3) de la respuesta correcta dentro de options
//   }
//
// Como NO usamos base de datos, este archivo es nuestra "BD" en memoria.
// Si quisieras agregar más preguntas, simplemente añade objetos a los arrays.
// 

const QUESTIONS = {
  programacion: [
    { question: "¿Qué significa la sigla 'HTML'?", options: ["HyperText Markup Language", "HighText Machine Language", "Hyper Transfer Module Language", "Home Tool Markup Language"], correct: 0 },
    { question: "¿Cuál de estos NO es un lenguaje de programación?", options: ["Python", "Java", "HTTP", "Ruby"], correct: 2 },
    { question: "¿Qué hace 'console.log()' en JavaScript?", options: ["Borra la consola", "Imprime un mensaje en la consola", "Cierra el navegador", "Ejecuta un servidor"], correct: 1 },
    { question: "¿Quién creó el lenguaje Python?", options: ["Linus Torvalds", "Guido van Rossum", "Dennis Ritchie", "Bjarne Stroustrup"], correct: 1 },
    { question: "En React, ¿qué hook se usa para manejar estado?", options: ["useEffect", "useState", "useRef", "useMemo"], correct: 1 },
    { question: "¿Qué significa 'CSS'?", options: ["Computer Style Sheets", "Creative Style System", "Cascading Style Sheets", "Colorful Style Sheets"], correct: 2 },
    { question: "¿Cuál es el operador de igualdad estricta en JavaScript?", options: ["==", "===", "=", "!="], correct: 1 },
    { question: "¿Qué es Node.js?", options: ["Un navegador", "Un entorno de ejecución de JavaScript", "Una base de datos", "Un framework CSS"], correct: 1 },
    { question: "¿Qué comando inicializa un repositorio Git?", options: ["git start", "git create", "git init", "git new"], correct: 2 },
    { question: "¿Cuál es la complejidad de búsqueda binaria?", options: ["O(n)", "O(log n)", "O(n²)", "O(1)"], correct: 1 }
  ],
  videojuegos: [
    { question: "¿En qué juego apareció por primera vez Mario?", options: ["Super Mario Bros", "Donkey Kong", "Mario Kart", "Super Mario 64"], correct: 1 },
    { question: "¿Cuál es la consola más vendida de la historia?", options: ["PlayStation 2", "Nintendo DS", "Game Boy", "PlayStation 4"], correct: 0 },
    { question: "¿Qué empresa creó The Legend of Zelda?", options: ["Sony", "Sega", "Nintendo", "Microsoft"], correct: 2 },
    { question: "¿Cuál es el nombre del protagonista de Halo?", options: ["Marcus Fenix", "Master Chief", "Solid Snake", "Doom Slayer"], correct: 1 },
    { question: "¿En qué año salió Minecraft oficialmente?", options: ["2009", "2011", "2013", "2010"], correct: 1 },
    { question: "¿Qué juego popularizó el género Battle Royale en 2017?", options: ["Fortnite", "PUBG", "Apex Legends", "Call of Duty"], correct: 1 },
    { question: "¿Quién es el villano principal de la saga Sonic?", options: ["Bowser", "Dr. Eggman", "Ganondorf", "Wario"], correct: 1 },
    { question: "¿Cuál es la franquicia de videojuegos más rentable?", options: ["Mario", "Pokémon", "Call of Duty", "GTA"], correct: 1 },
    { question: "¿En qué juego se puede 'craftear' una pico de diamante?", options: ["Terraria", "Minecraft", "Roblox", "Stardew Valley"], correct: 1 },
    { question: "¿Cuál es el personaje principal de God of War?", options: ["Kratos", "Atreus", "Zeus", "Odin"], correct: 0 }
  ],
  anime: [
    { question: "¿Quién es el protagonista de Naruto?", options: ["Sasuke Uchiha", "Naruto Uzumaki", "Kakashi Hatake", "Itachi Uchiha"], correct: 1 },
    { question: "¿En qué anime aparece el 'Cuaderno de la Muerte'?", options: ["Bleach", "Death Note", "Tokyo Ghoul", "Attack on Titan"], correct: 1 },
    { question: "¿Cuál es el sueño de Monkey D. Luffy?", options: ["Ser el Hokage", "Ser Rey de los Piratas", "Vencer a su padre", "Encontrar a su hermano"], correct: 1 },
    { question: "¿Quién creó Dragon Ball?", options: ["Eiichiro Oda", "Masashi Kishimoto", "Akira Toriyama", "Hajime Isayama"], correct: 2 },
    { question: "En Attack on Titan, ¿cómo se llaman los gigantes en japonés?", options: ["Kaiju", "Titan", "Oni", "Yokai"], correct: 1 },
    { question: "¿Cuántos Pokémon había originalmente en la primera generación?", options: ["150", "151", "152", "149"], correct: 1 },
    { question: "¿Qué estudio produjo 'El Viaje de Chihiro'?", options: ["Studio Trigger", "Studio Ghibli", "Madhouse", "MAPPA"], correct: 1 },
    { question: "¿Cuál es el nombre real de 'L' en Death Note?", options: ["L Lawliet", "Light Yagami", "Near", "Mello"], correct: 0 },
    { question: "¿De qué anime es la frase 'Plus Ultra'?", options: ["My Hero Academia", "One Piece", "Demon Slayer", "Jujutsu Kaisen"], correct: 0 },
    { question: "¿Qué fruta del diablo comió Luffy?", options: ["Mera Mera no Mi", "Gomu Gomu no Mi", "Hie Hie no Mi", "Yami Yami no Mi"], correct: 1 }
  ],
  general: [
    { question: "¿Cuál es la capital de Australia?", options: ["Sídney", "Melbourne", "Canberra", "Perth"], correct: 2 },
    { question: "¿En qué continente está Egipto?", options: ["Asia", "África", "Europa", "Oceanía"], correct: 1 },
    { question: "¿Cuántos planetas tiene el sistema solar?", options: ["7", "8", "9", "10"], correct: 1 },
    { question: "¿Quién pintó la Mona Lisa?", options: ["Van Gogh", "Picasso", "Da Vinci", "Miguel Ángel"], correct: 2 },
    { question: "¿Cuál es el río más largo del mundo?", options: ["Nilo", "Amazonas", "Yangtsé", "Misisipi"], correct: 1 },
    { question: "¿En qué año llegó el hombre a la Luna?", options: ["1965", "1969", "1972", "1959"], correct: 1 },
    { question: "¿Cuál es el idioma más hablado del mundo?", options: ["Inglés", "Español", "Chino mandarín", "Hindi"], correct: 2 },
    { question: "¿Cuántos huesos tiene el cuerpo humano adulto?", options: ["186", "206", "256", "306"], correct: 1 },
    { question: "¿Cuál es el océano más grande?", options: ["Atlántico", "Índico", "Pacífico", "Ártico"], correct: 2 },
    { question: "¿Quién escribió 'Cien años de soledad'?", options: ["Mario Vargas Llosa", "Gabriel García Márquez", "Pablo Neruda", "Jorge Luis Borges"], correct: 1 }
  ],
  matematicas: [
    { question: "¿Cuánto es 7 × 8?", options: ["54", "56", "58", "64"], correct: 1 },
    { question: "¿Cuál es la raíz cuadrada de 144?", options: ["10", "11", "12", "14"], correct: 2 },
    { question: "¿Cuánto vale π (pi) aproximadamente?", options: ["3.14", "3.41", "2.71", "1.61"], correct: 0 },
    { question: "Si un triángulo es equilátero, ¿cuánto miden sus ángulos?", options: ["45°", "60°", "90°", "120°"], correct: 1 },
    { question: "¿Cuánto es 15% de 200?", options: ["20", "25", "30", "35"], correct: 2 },
    { question: "¿Cuál es el siguiente número primo después de 7?", options: ["9", "10", "11", "13"], correct: 2 },
    { question: "¿Cuánto es 2 elevado a la 10?", options: ["512", "1024", "2048", "256"], correct: 1 },
    { question: "Si x + 5 = 12, ¿cuánto vale x?", options: ["5", "6", "7", "8"], correct: 2 },
    { question: "¿Cuántos lados tiene un octágono?", options: ["6", "7", "8", "10"], correct: 2 },
    { question: "¿Cuál es el número e aproximado?", options: ["2.71", "3.14", "1.41", "1.61"], correct: 0 }
  ],
  peliculas: [
    { question: "¿Quién dirigió 'Titanic'?", options: ["Steven Spielberg", "James Cameron", "Christopher Nolan", "Martin Scorsese"], correct: 1 },
    { question: "¿En qué película aparece la frase 'Que la fuerza te acompañe'?", options: ["Star Trek", "Star Wars", "Guardianes de la Galaxia", "Interstellar"], correct: 1 },
    { question: "¿Quién interpreta a Iron Man en el MCU?", options: ["Chris Evans", "Robert Downey Jr.", "Mark Ruffalo", "Chris Hemsworth"], correct: 1 },
    { question: "¿Cuál fue la primera película de Pixar?", options: ["Toy Story", "Bichos", "Monsters Inc.", "Buscando a Nemo"], correct: 0 },
    { question: "¿En qué año salió 'El Padrino'?", options: ["1970", "1972", "1974", "1976"], correct: 1 },
    { question: "¿Quién dirigió 'Pulp Fiction'?", options: ["Martin Scorsese", "Quentin Tarantino", "Stanley Kubrick", "David Fincher"], correct: 1 },
    { question: "¿Cuál es la película más taquillera de la historia?", options: ["Avatar", "Avengers Endgame", "Titanic", "Star Wars Force Awakens"], correct: 0 },
    { question: "¿Qué actor interpreta a Jack Sparrow?", options: ["Orlando Bloom", "Johnny Depp", "Brad Pitt", "Tom Cruise"], correct: 1 },
    { question: "¿En qué película se dice 'Yo soy tu padre'?", options: ["Star Wars Episodio IV", "Star Wars Episodio V", "Star Wars Episodio VI", "Star Wars Episodio I"], correct: 1 },
    { question: "¿Cuántos premios Oscar ganó 'El Señor de los Anillos: El Retorno del Rey'?", options: ["9", "10", "11", "12"], correct: 2 }
  ]
};

// Etiquetas "bonitas" de cada categoría para mostrarlas en la interfaz
const CATEGORY_LABELS = {
  programacion: { label: 'Programación', emoji: '💻' },
  videojuegos:  { label: 'Videojuegos',  emoji: '🎮' },
  anime:        { label: 'Anime',        emoji: '⛩️' },
  general:      { label: 'Cultura General', emoji: '🌍' },
  matematicas:  { label: 'Matemáticas',  emoji: '➗' },
  peliculas:    { label: 'Películas',    emoji: '🎬' }
};

// 
// Función auxiliar para mezclar (barajar) un array al estilo Fisher-Yates.
// La usamos para que en cada partida las preguntas salgan en orden distinto.
// 
function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 
// getRandomQuestions(category, n)
// Devuelve n preguntas aleatorias de la categoría pedida.
// Si la categoría es 'mix' o no existe, mezcla preguntas de TODAS.
// 
function getRandomQuestions(category, n = 10) {
  let pool;
  if (category === 'mix' || !QUESTIONS[category]) {
    // Mezcla: une todas las preguntas en un solo array
    pool = Object.values(QUESTIONS).flat();
  } else {
    pool = QUESTIONS[category];
  }
  return shuffle(pool).slice(0, n);
}

module.exports = { QUESTIONS, CATEGORY_LABELS, getRandomQuestions };
