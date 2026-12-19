# Chess---Neural-engine
A desktop chess application featuring a custom chess engine, trainable neural networks, and an integrated AI training and benchmarking environment.

[Download Chess Arena for Windows](https://github.com/joeel173/Chess---Neural-engine/releases/download/v1.0/Chess-Arena.zip)

# Chess · Neural Engine

Aplicación local de ajedrez para Windows. La versión **Arena 1.0** incorpora un buscador propio, dos redes entrenables y un laboratorio de evaluación. En la raíz de este proyecto están el código, los pesos de investigación y los experimentos. La aplicación y la terminología de sus controles están en inglés.

## Primer uso

Abre **Abrir Chess.cmd** o **release/Chess/Chess.exe**. Conserva los archivos vecinos. El juego, el entrenamiento y los experimentos de Arena funcionan sin conexión.

| Objetivo | Ruta en la aplicación |
| --- | --- |
| Jugar | Play → New Game. Elige blancas, negras o color aleatorio. En Settings cambia Difficulty. |
| Ver las variantes | Play → Tree. Pulsa una candidata. Network devuelve la vista neuronal. Las evaluaciones de búsqueda pueden diferir de la valoración estática de la posición seleccionada. |
| Continuar el modelo antiguo | Training → Model Manager. El botón Benchmark de esta pantalla sigue midiendo al campeón v1. |
| Entrenar la nueva red | Arena → Learn → New · seeded weights → 64 × 32 × 1 → Train generation. Empieza con 10 partidas y Balanced. |
| Examinar los pesos ya entrenados | Arena → Archive → Import checkpoint. Elige `Modelos/Research-731.json`. Usa Network y Visual, o introduce una FEN y pulsa Evaluate. |
| Medir cambios | Arena → Match → Validation. Elige A y B. Quick son 40 partidas. El archivo JSON guarda la configuración y las partidas. |
| Buscar errores | Arena → Tactics → Run suite. Cada fila abre el tablero de origen. Review replay requiere experiencias del entrenamiento local de Arena. |
| Aprobar un candidato | Match → Promotion. Se requieren al menos 200 partidas y los controles descritos en BENCHMARK.md. Archive permite volver a una versión aprobada. |

**El modelo de investigación sigue siendo un candidato.** A una media jugada obtuvo 73,25 % contra su inicialización en 200 partidas. Con búsqueda de capturas, profundidad máxima dos y 6.000 nodos obtuvo 14,47 % sobre 19 pares completos. Hay una regresión muy importante al cambiar de presupuesto. Consulta EXPERIMENTS.md antes de hacer afirmaciones sobre fuerza.

## Desarrollo

```powershell
Set-Location -LiteralPath 'C:\ruta\Chess'
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
npm.cmd test
npm.cmd run build
node.exe scripts/pack.mjs
```

Se probaron Node 26.15.1 y npm 11.21.3. El proyecto conserva el bloqueo de dependencias. Si faltan, `npm.cmd ci` puede requerir conexión. Cierra la aplicación antes de empaquetar. Con Electron ya preparado, la última orden actualiza el ejecutable portátil. `npm.cmd run pack` también prepara Electron y recompila. `npm.cmd start` abre la versión empaquetada. El instalador NSIS es opcional y no forma parte de esta verificación.

## Datos y restauración

El perfil del ejecutable portátil está en `perfil/`. La verificación usa `perfil-pruebas/`. Una instalación fuera de la raíz puede usar el perfil estándar de Electron. Los datos v1 están en localStorage bajo `chess-model-v1`, `saved-net` y `paired-benchmark-v1`. Arena usa una base IndexedDB separada. Importa los formatos por sus respectivas pantallas. Los JSON de investigación y los PGN exportados por la distribución portátil se guardan en `Modelos/`.

Antes de restaurar, cierra Chess y conserva una copia del perfil y de los cambios actuales. `Backups/Before-Arena-01` contiene la fuente anterior, dist, configuración, perfil con la aplicación cerrada y exportaciones. Restaura primero en una copia separada de la raíz, recupera sus dependencias y empaqueta. Evita mezclar bases LevelDB o abrir la copia como si fuera el perfil activo. Conserva los perfiles y las partidas personales en privado.

## Guía para la siguiente sesión

- [Arquitectura](ARCHITECTURE.md) describe la auditoría y dónde se ejecuta cada operación.
- [Entrenamiento](TRAINING.md) detalla objetivos, memoria, ajustes y profesor local opcional.
- [Evaluación](BENCHMARK.md) define los conjuntos, la protección y cómo interpretar el informe.
- [Experimentos](EXPERIMENTS.md) reúne números reales, controles, limitaciones y reproducción.
- [Hoja de ruta](ROADMAP.md), [cambios](CHANGELOG.md) y [relevo del agente](AGENT_HANDOFF.md) delimitan lo pendiente.

TRAINING-UPDATE.md y TECNICA.md son referencias históricas. La documentación original completa sigue en la copia previa. La versión del paquete de escritorio sigue en 1.0.0 para conservar su identidad. El motor y los resultados identifican su protocolo por separado.

La descarga del código fuente no incluye Chess.exe. Para usar el lanzador, descarga y extrae el ZIP completo de la sección Releases.
