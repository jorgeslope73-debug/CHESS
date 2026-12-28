# CHESS

Ajedrez online con tablero 3D, partidas públicas y privadas, chat y reconexión.

[Jugar a CHESS](https://jorgeslope73-debug.github.io/CHESS/)

## Desarrollo

Con Node.js 22.12 o posterior, ejecuta `npm install` y `npm run dev`. Para probar el juego en red en local, configura `VITE_CHESS_RELAY` con un servidor de pruebas que admita el origen local.

## Publicación

Ejecuta `npm run pages` para regenerar el sitio estático de la raíz desde `src/` y `public/`. Guarda el código y los archivos generados en `main`. Para publicar en GitHub Pages, actualiza la rama `gh-pages` al commit probado de `main` mediante avance rápido.

## Servidor

El cliente usa el servidor WebSocket de Render configurado en `src/.env.production`. La carpeta `relay/` contiene el código del servidor y sus dependencias. El servicio de Render sigue vinculado a `jorgeslope73-debug/jorge` para mantener las salas existentes. Cambiar solo la copia de `relay/` en este repositorio no actualiza Render.
