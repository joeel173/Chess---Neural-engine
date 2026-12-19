# Arquitectura y auditoría

## Decisiones de plataforma

Se conservan Electron, Vite, React y TypeScript. El equipo observado tiene Ryzen 7 5800H, 16 procesadores lógicos, unos 13,86 GiB de RAM utilizables, 4,9 GiB libres en la inspección y unos 279 GiB de disco libres. El registro mostraba Radeon de 2 GiB y RTX 3050 Ti de 4 GiB. La consulta de núcleos físicos por CIM no estuvo disponible. Tampoco se verificaron CUDA ni los controladores de cómputo. En PATH no aparecieron Rust, clang, g++, cl, nvidia-smi ni Stockfish.

Decisión provisional de usar CPU y trabajadores web. Permite ejecutar las pruebas reales en Windows sin instalar compiladores. Se midió el rendimiento del generador y de dos redes en este portátil. Todavía falta comparar un prototipo Rust/WASM en condiciones idénticas. Un módulo nativo requeriría mantener el empaquetado para la ABI de Electron o un proceso aislado. No se presupone una mejora por migrar.

## Auditoría del diseño anterior

La red v1 de seis señales y ocho unidades ocultas solo ajusta la salida. El modelo tiene poca capacidad para representar relaciones espaciales. Las partidas cortas con rivales similares, aperturas fijas y abundantes tablas pueden dar señales pobres. El mismo resultado final explica mal errores intermedios. El reinicio tras cada validación no aprobada podía borrar progreso. La selección repetida sobre pocos casos sesga la estimación y entrenar sin memoria favorece el olvido. El buscador antiguo examinaba las respuestas a siete candidatas. El benchmark histórico usa una media jugada y mide otra política. Estas son limitaciones e hipótesis, no causas demostradas de una partida individual.

Se corrigió `src/benchmark.test.ts`. Antes simulaba 50 partidas y leía pesos de campeón que podían seguir siendo los originales. Ahora usa el candidato y comprueba la desigualdad. Los perfiles antiguos continúan disponibles. El modo protegido v1 conserva sus propios criterios de promoción. Las pruebas de signos de Arena tienen una población y unos umbrales distintos.

## Componentes

| Código | Función |
| --- | --- |
| main.cjs y preload.cjs | Ventana, perfil, controles de pantalla completa, aislamiento de contexto, sandbox, navegación bloqueada, descargas blob restringidas a Chess-numero.json o .pgn. |
| src/App.tsx, Board.tsx, Network.tsx, Tree.tsx | Partida, animación, visualización v1, variantes SAN y señales agrupadas del modelo residual. |
| src/think.worker.ts y engine/play.ts | Solicitud v2 con id, FEN de partida, historial, copia del modelo y límites. Devuelve lista de candidatas, estadísticas y modelo analizado. |
| src/engine/board.ts | Casillas firmadas a1=0, bitboards BigInt por pieza y color, ocupación, rey, tablas de ataque y rayos. Zobrist de 64 bits, material, derechos, captura al paso legal y reloj reversibles. |
| src/engine/search.ts | Negamax, alfa-beta, profundización iterativa, ordenación, capturas, evasiones de jaque, tabla y variantes. |
| src/engine/evaluation.ts, neural.ts | Evaluación clásica, redes de dos perspectivas, objetivos, derivadas, optimización y selección de pesos. |
| src/Arena.tsx, engine/session.ts | Controles, congelación de referentes, trabajadores, progreso, clasificación, ajustes y escritura en serie. |
| src/engine/arena.ts, arena.worker.ts, tactics.ts | Aperturas, partidas, estadística, tareas en segundo plano, táctica y revisión. |
| src/engine/vault.ts | Formato 1 en IndexedDB chess-arena, almacén lab. Estado, bloques samples y partidas games. La actualización del índice y su contenido comparte transacción. |
| src/training.ts, train.worker.ts, protection.ts, storage.ts | Aprendizaje y protección v1, importación y migración históricas. |
| experiments/ | Ensayos fuera del perfil, resultados JSON y adaptador UCI opcional de terminal. |

## Invariantes del motor

1. La posición usa enteros positivos para blancas y negativos para negras. La evaluación estática y las etiquetas tienen perspectiva blanca. Negamax cambia al jugador al turno exactamente al evaluar. La lista se expresa desde la raíz. El marcador del tablero mantiene perspectiva blanca.
2. El historial de la partida se reconstruye antes de buscar. En una FEN aislada se desconoce la repetición anterior. Se comprueba legalidad mediante simulación reversible, incluido dejar al rey expuesto. chess.js sigue verificando la partida real, SAN y las repeticiones PGN de Arena.
3. La tabla local tiene hasta 65.536 entradas por análisis. Guarda profundidad, tipo de cota, variante y contexto de historial reversible. Las puntuaciones de mate se normalizan al guardar y leer. Un contexto distinto puede guiar el orden sin autorizar un corte.
4. Se buscan todas las alternativas de raíz con ventanas completas para obtener puntuaciones comparables. Los nodos interiores usan orden de tabla, capturas y promociones, dos jugadas asesinas por nivel e historial. La quietud profundiza en capturas y promociones hasta siete extensiones y sigue las evasiones en jaque. Su protección extrema tras 16 extensiones valora las evasiones legales estáticamente.
5. Se conserva la última profundidad completa. Sin una primera iteración terminada se informa de búsqueda parcial y se elige entre raíces ya calculadas, o el primer movimiento legal si no se terminó ninguno. El presupuesto temporal se comprueba cada 32 nodos. El tiempo total incluye trabajo auxiliar y puede superar el nominal.
6. Tree dibuja hasta cuatro variantes con cinco medias jugadas, totales y una muestra real de corte por rama cuando existe. Los contadores por rama corresponden a la iteración mostrada y los totales incluyen las iteraciones anteriores y la interrumpida. Las animaciones reproducen datos acotados del análisis. La red v2 agrupa las 32 activaciones en ocho sumas de cuatro contribuciones previas a tanh. Technical deja inspeccionar las dos activaciones y el peso de salida por neurona. Las seis filas estáticas son factores del evaluador base.

## Costes abiertos

Solo el material y el estado del tablero son incrementales. Las características se recalculan. El evaluador v1 convierte a FEN y el espacial recorre vectores densos con entradas dispersas. El árbol no transmite un flujo completo en vivo. IndexedDB guarda objetos estructurados y vuelve a escribir metadatos de generaciones, lo cual puede encarecer archivos muy largos. Una sola ventana debe llevar la sesión de escritura. Falta coordinación entre procesos.
