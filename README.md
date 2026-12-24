# Romanticismo

Dedicatoria web: fotos que aparecen al deslizar, música de fondo y un final con rosas. HTML, CSS y JavaScript sin dependencias ni build.

- `config.js`: textos, fotos, canción y segundo de inicio.
- `torbellino.js`: la escena 3D de toda la página (Three.js desde CDN). Sin WebGL se ve la versión en 2D.
- `mensaje.mp3`: mensaje de voz que se escucha en la carta final.
- `fotos/`: imágenes en JPG.
- Canción: se escucha desde el video oficial de YouTube (`youtube` en `config.js`). Con `youtube: null` usa `musica.mp3`, en la raíz.

## Ver en local

    python3 -m http.server 8000

## Publicar

Cada push a `main` se publica solo en https://para-iara.vercel.app y en GitHub Pages.

## Flores amarillas

`flores-amarillas/index.html`: corazón de partículas en 3D (Three.js desde CDN). Textos, fotos y música se cambian en el objeto `CONFIG` del mismo archivo. Se ve en `/flores-amarillas/`.
