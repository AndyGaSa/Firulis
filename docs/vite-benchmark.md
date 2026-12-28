# Firulis con Vite 8.4.6

Comparativa con main en `3d25eb8`. La rama experimental mantiene el arranque normal y el Dockerfile. Vite combina los scripts clásicos en su orden original y minifica JS y CSS. El servidor mantiene Brotli, gzip y caché por revisión. Los nombres bundle.js y bundle.css evitan reutilizar el CSS original de la misma revisión.

## Resultados

| Mediana o tamaño | main | Vite | Reducción |
|---|---:|---:|---:|
| JS y CSS de entrada sin comprimir | 196 911 B | 131 925 B | 33,0 % |
| JS y CSS transferidos en frío, con cabeceras estimadas | 69 122 B | 49 875 B | 27,8 % |
| Recursos JS y CSS de entrada | 9 | 2 | 7 archivos |
| JS y CSS transferidos al volver | 0 B | 0 B | Sin cambio |
| Acceso en frío | 492 ms | 489 ms | 3 ms |
| Acceso al volver | 249 ms | 209 ms | 40 ms |
| Hoy en frío | 551 ms | 528 ms | 23 ms |
| Hoy al volver | 233 ms | 223 ms | 10 ms |

El ahorro de bytes es claro. Los tiempos se solapan entre versiones y la muestra es pequeña. No hay evidencia suficiente para prometer una mejora perceptible en iOS. El paso adicional npm run build tardó 516 ms de mediana en cinco ejecuciones después de calentar (509, 529, 516, 541 y 485 ms). Vite se usa solo durante la construcción.

## Método y límites

- Linux, Node 24.22.3, Chromium 156.0.8078.79, Playwright Python 1.62.0, ventana de 390 × 844, 4 Mbit/s de descarga, 2 Mbit/s de subida y 60 ms de latencia simulados.
- Dos procesos locales, SQLite en memoria y una cuenta sintética por servidor. Cada pareja alterna el orden. Siete muestras por variante y pantalla tras descartar la primera pareja. Cada muestra abre un contexto nuevo y repite la navegación con su caché. Los tiempos van del inicio de navegación a la inserción del formulario o del SVG de Mimo en Hoy. No equivalen al pintado final, al LCP ni al tiempo de interacción.
- Resource Timing suma transferSize de las URL versionadas. Excluye imágenes, HTML, APIs y el service worker. Se mantienen los fondos y el resto de recursos originales.
- Se comprobó el botón de contraseña y la apertura de la tienda en cada pareja. Una comprobación aparte comparó capturas con movimiento reducido y aleatoriedad fija. Cero píxeles distintos en acceso, Hoy y tienda. Falta validar en Safari físico, con historiales largos y con Google SSO real.
- Las 43 pruebas pasan con Node y Bun tanto con recursos originales como compilados. Las pruebas unitarias siguen importando los módulos originales. Las de HTTP verifican el HTML y la descompresión de los archivos servidos. Lint y formato pasan. npm audit comunicó cero vulnerabilidades.

## Reproducción

Desde la raíz, con Chromium y Playwright Python instalados, ejecutar en Linux:

```sh
npm ci
npm run build
npm test
FIRULIS_VITE=1 npm test
bun run check
FIRULIS_VITE=1 bun test
python scripts/benchmark.py
```

Por defecto el script compara los dos modos del mismo checkout. Para repetir contra el commit original, definir BASE_DIR con la ruta a un checkout de 3d25eb8 con dependencias instaladas. Para probar manualmente, usar npm run start:vite tras compilar, con las variables de servidor habituales y una base de pruebas. Volver a compilar al modificar el frontend. Estas mediciones preceden a la integración en Docker. La imagen de producción ahora incluye dist y utiliza los archivos Brotli y gzip preparados durante la compilación.

## Datos brutos

Pantalla, repetición (0 es calentamiento), variante (0 es main y 1 es Vite) y dos ternas de tiempo en ms, número de archivos y bytes transferidos. La primera terna corresponde a caché fría y la segunda a la visita repetida.

```
156.0.8078.79
login 0 0 [501, 9, 69122, 254, 9, 0]
login 0 1 [498, 2, 49875, 185, 2, 0]
login 1 1 [465, 2, 49875, 225, 2, 0]
login 1 0 [492, 9, 69122, 254, 9, 0]
login 2 0 [473, 9, 69122, 243, 9, 0]
login 2 1 [466, 2, 49875, 199, 2, 0]
login 3 1 [507, 2, 49875, 227, 2, 0]
login 3 0 [506, 9, 69122, 266, 9, 0]
login 4 0 [516, 9, 69122, 264, 9, 0]
login 4 1 [469, 2, 49875, 209, 2, 0]
login 5 1 [522, 2, 49875, 205, 2, 0]
login 5 0 [486, 9, 69122, 249, 9, 0]
login 6 0 [479, 9, 69122, 240, 9, 0]
login 6 1 [489, 2, 49875, 181, 2, 0]
login 7 1 [576, 2, 49875, 299, 2, 0]
login 7 0 [496, 9, 69122, 237, 9, 0]
login medians [[492, 9, 69122, 249, 9, 0], [489, 2, 49875, 209, 2, 0]]
today 0 0 [528, 9, 69122, 214, 9, 0]
today 0 1 [435, 2, 49875, 260, 2, 0]
today 1 1 [508, 2, 49875, 216, 2, 0]
today 1 0 [587, 9, 69122, 233, 9, 0]
today 2 0 [551, 9, 69122, 234, 9, 0]
today 2 1 [557, 2, 49875, 268, 2, 0]
today 3 1 [528, 2, 49875, 245, 2, 0]
today 3 0 [568, 9, 69122, 209, 9, 0]
today 4 0 [600, 9, 69122, 223, 9, 0]
today 4 1 [589, 2, 49875, 226, 2, 0]
today 5 1 [505, 2, 49875, 213, 2, 0]
today 5 0 [504, 9, 69122, 239, 9, 0]
today 6 0 [528, 9, 69122, 223, 9, 0]
today 6 1 [525, 2, 49875, 223, 2, 0]
today 7 1 [541, 2, 49875, 197, 2, 0]
today 7 0 [520, 9, 69122, 267, 9, 0]
today medians [[551, 9, 69122, 233, 9, 0], [528, 2, 49875, 223, 2, 0]]
```
