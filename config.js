// Todo lo que se personaliza está acá. No hace falta tocar index.html.
const CONFIG = {
  // Pantalla de entrada. Al tocar el botón arranca la música.
  // No protege las fotos: es parte de la sorpresa. Con clave: "" queda solo el botón.
  entrada: {
    titulo: "Hay algo para vos",
    ayuda: "Escribí tu nombre para entrar",
    campo: "Tu nombre",
    clave: "Iara", // no distingue mayúsculas ni acentos
    boton: "Entrar",
    error: "Mmm, esto es para otra persona",
  },

  // Portada: se lee "Para <nombre>"
  nombre: "vos Iara <3",
  bajada: "Guardé nuestros momentos en un solo lugar. Deslizá despacio.",

  // La canción, desde el video oficial de YouTube. Con youtube: null usa el mp3 de abajo
  youtube: {
    video: "Vd2VpTH6LqU", // Tan Biónica - Beautiful, canal oficial. El de Vevo (icJWvnwZh6U) no se puede usar en vercel.app (lo que va después de "v=" en el link)
    titulo: "Nuestra canción",
    ayuda: "Si no arranca sola, tocá play",
    boton: "Seguir",
  },

  // Dejá el mp3 al lado de index.html con este nombre
  musica: "musica.mp3",
  inicio: 5, // segundo en el que arranca la canción
  volumen: 0.7,

  // La foto protagonista: va en la portada y en la carta final
  destacada: { src: "fotos/3.jpg", texto: "Con vos, a todas las canchas" },

  // Fotos en orden de aparición (entre 4 y 10). "texto" se escribe a mano debajo.
  fotos: [
    { src: "fotos/1.jpg", texto: "Nosotros y una canción de fondo" },
    { src: "fotos/2.jpg", texto: "El mejor paisaje sos vos" },
    { src: "fotos/4.jpg", texto: "Tus besos, siempre" },
    { src: "fotos/5.jpg", texto: "Entre tanta gente, vos" },
    { src: "fotos/6.jpg", texto: "Mi lugar es al lado tuyo" },
    { src: "fotos/7.jpg", texto: "Y todas las que faltan" },
  ],

  pista: "Deslizá", // ayuda que aparece sobre la primera foto

  // Antes del botón final
  tituloFinal: "Falta la última flor",
  ayudaFinal: "Tocá la rosa",

  // Frases que giran de fondo en el torbellino de rosas
  frases: [
    "sos la única rosa de mi planeta",
    "te quierooo",
    "con vos, a todas las canchas",
    "te pienso",
    "mi lugar es al lado tuyo",
    "gracias por todo",
  ],
  botonCarta: "Abrir la carta",

  // Carta que aparece entre las rosas
  carta: "Con todo lo lindo y todo lo difícil que tiene la vida, qué suerte cruzarla con vos.",
  // Cartitas extra: cada una va en un sobrecito al lado de "Abrir la carta" (hasta 2). Con [] no aparecen
  cartitas: [
    `Gasté
Mi suerte al conocerte
Pero bendito el día
Me aceleras al verte esperando en la puerta
Sabiendo que hoy eres mía`,
    `Tanto tengo para darte
Nunca he sentido algo parecido
Es como un ángel
Que vino a salvarme
Nunca he sentido algo parecido`,
  ],
  // Mensaje de voz: el botón va sobre la foto de la carta. Con src: "" no aparece
  voz: { src: "mensaje.mp3", boton: "Escuchame", sonando: "Matías..." },
  cierre: "Te amo",
  firma: "Matías",
};
