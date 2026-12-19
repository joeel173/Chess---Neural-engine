# Relevo para el próximo agente de programación

## Estado al cerrar esta entrega

Trabaja en `C:\ruta\Chess`. La fuente activa está en la raíz y en src. Abre README.md, ARCHITECTURE.md, TRAINING.md, BENCHMARK.md y EXPERIMENTS.md. ROADMAP.md prioriza lo pendiente. La copia de referencia previa está en Backups/Before-Arena-01. No edites las copias de seguridad ni uses perfil/ para experimentos. Conserva la aplicación de Windows en inglés y los documentos en español. No publiques los perfiles, pesos ni resultados fuera de la carpeta.

**Resultado principal**. Research-731 mejoró frente a su inicialización con la búsqueda superficial usada para generar datos. Al activar quietud con dos medias jugadas y 6.000 nodos cayó a 14,47 % sobre 19 pares completos. Hay una regresión que explicar antes de promover candidatos. No se ha demostrado una mejora sostenida del campeón, ni un Elo, ni una ventaja contra un rival externo. El usuario quiere poder verificar el aprendizaje y enseñarlo de forma honesta.

La distribución de uso normal está en release/Chess. El lanzador Abrir Chess.cmd abre esa versión. La carpeta release/QA contiene una copia preparada por scripts/qa.mjs que fuerza --verify-chess y se puede abrir desde el escritorio sin usar el perfil personal. Cierra la copia antes de regenerarla. El ejecutable personal no se inició durante las pruebas. En la terminal restringida, scripts/check-native.mjs falla con 0x80000003 antes del informe. El mismo paquete con la selección de perfil de QA sí abrió desde Windows y entrenó correctamente. No desactives sandbox ni aislamiento para sortear un error de arranque.

## Mapa de cambios

- `src/engine/board.ts` contiene la posición firmada y las operaciones reversibles. Antes de tocar la generación ejecuta board.test.ts y conserva PERFT y equivalencia con chess.js.
- `src/engine/search.ts` contiene los límites, la tabla, la quietud y las estadísticas. `engine/play.ts` convierte a SAN. `src/think.worker.ts` usa solicitudes versión 2. `src/search.ts` sigue siendo el control histórico.
- `src/engine/evaluation.ts` combina una base en centipeones con un residual antisimétrico. `neural.ts` implementa entrenamiento. No confundas score blanco de los ejemplos con score relativo al jugador de la raíz.
- `src/engine/arena.ts` ejecuta encuentros, computa pares y toma decisiones. `session.ts` congela modelos y ordena trabajos, `arena.worker.ts` analiza, simula o ajusta y `vault.ts` conserva el estado. `src/Arena.tsx` ofrece Match, Learn, Tactics y Archive. `src/Tree.tsx` representa líneas y grupos de activaciones reales.
- Training y su Benchmark siguen siendo la vía histórica v1. El modelo protegido utiliza guard.champion y el candidato usa guard.candidate. Arena usa una base separada. Si no hay generación aprobada, Play toma el campeón v1. Una importación v2 entra como candidata. Nunca escribas un candidato directamente en el puntero de campeón.
- `experiments/SHA256.json` contiene las huellas de la entrega para los archivos principales. Los informes originales y la red de investigación sirven de referencia. Los tiempos pueden cambiar. Chrome y Electron mostraron métricas iguales a seis decimales pero hashes distintos al entrenar desde cero. Para repetir exactamente una comparación importa la misma red congelada y registra el entorno.

## Comprobaciones

```powershell
Set-Location -LiteralPath 'C:\ruta\Chess'
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
npm.cmd test
npm.cmd run build
npm.cmd run check
node.exe scripts/check-arena.mjs
node.exe scripts/check-protected.mjs
node.exe scripts/check-polish.mjs
node.exe node_modules/vitest/vitest.mjs run --config experiments/config.ts experiments/protocol.test.ts
node.exe scripts/pack.mjs
node.exe scripts/qa.mjs
```

Los scripts de navegador usan servidores Vite en bucle local, Chrome instalado y contextos temporales. Las capturas están en Screenshots/Arena. Los ensayos largos tienen configuraciones independientes y comandos específicos en EXPERIMENTS.md. No ejecutes todos los ensayos largos en paralelo sobre los mismos archivos. El adaptador de profesor necesita CHESS_UCI explícito. El simulador de protocolo solo prueba el transporte y la perspectiva.

## Siguiente intervención recomendada

1. Conserva Research-731 y su inicialización create('features',731). Usa un directorio diferente en experiments para las siguientes pruebas. Define aperturas de desarrollo antes de medir y no selecciones los pesos con las aperturas de auditoría ya consultadas.
2. Para la misma lista de posiciones contrasta quietud activada y desactivada, profundidad uno y dos y un presupuesto que permita completar dos medias jugadas. Registra por jugador los fallos de primera iteración, la profundidad completada, cambios de mejor jugada, signo del residual y pérdida tras recapturas. Revisa las partidas y los finales con diferencias grandes.
3. Entrena varias semillas sobre datos de búsqueda comparable. Mide pérdida fuera de muestra y resultados sobre los mismos pares. Mantén una referencia clásica y una red sin entrenar. Aumenta el tamaño de las muestras y controla por familia antes de declarar victoria.
4. Si el candidato supera validación, prueba la promoción protegida con una configuración cercana a Play. No rebajes las condiciones tras ver el resultado. Conserva tanto el candidato como el campeón anterior y comprueba restauración. Reserva una auditoría nueva.
5. Comprueba después carga sostenida de IndexedDB, reanudación tras interrupción y coste por característica. La política histórica adaptada en las ablaciones, la suite pedagógica y las banderas de revisión no sustituyen un rival independiente ni una suite externa validada.

No hay un proceso de entrenamiento personal en marcha iniciado por esta entrega. Las pruebas no requieren reinicializar datos de usuario.
