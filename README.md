# Romanticismo

Dedicatoria web: fotos que aparecen al deslizar, música de fondo y un final con rosas. HTML, CSS y JavaScript sin dependencias ni build.

- `config.js`: textos, fotos, canción y segundo de inicio.
- `fotos/`: imágenes en JPG.
- `musica.mp3`: va en la raíz, al lado de `index.html`. Sin ese archivo la página funciona en silencio.

## Ver en local

    python3 -m http.server 8000

## Publicar

    npx vercel --prod
