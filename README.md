# Fuerza en casa: app de registro

Dirección: https://leirecheng.github.io/fuerza-en-casa/

App web instalable (PWA) para registrar las sesiones del plan de fuerza. Sin dependencias ni compilación: basta con servir esta carpeta por HTTPS.

## Archivos
- `index.html`, `styles.css`: interfaz.
- `data.js`: catálogo del plan (ejercicios, gomas, rutinas, fases). Para cambiar el plan, edita este archivo.
- `db.js`: almacenamiento en IndexedDB (los datos se quedan en el dispositivo).
- `app.js`: pantallas, progresión doble, cronómetro, descanso, exportación.
- `sw.js`: caché para usarla sin conexión. **Al cambiar cualquier archivo, sube `CACHE = 'fuerza-v1'` a `v2`, `v3`…** para que los dispositivos descarguen la versión nueva.
- `manifest.webmanifest`, `icons/`: instalación en la pantalla de inicio.

## Probar en el ordenador
```
cd app
python -m http.server 8000
```
y abre http://localhost:8000

## Instalar
- Android (Chrome): menú ⋮ → «Instalar aplicación» o «Añadir a pantalla de inicio».
- iPad (Safari): botón Compartir → «Añadir a pantalla de inicio». Ábrela siempre desde ese icono.

## Copias de seguridad
Ajustes → Exportar JSON. Para pasar los datos a otro dispositivo, exporta en uno e importa en el otro.
