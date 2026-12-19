# Medición y protección

## Procedimiento

1. Decide la comparación antes de mirar resultados. Congela los modelos y registra los hashes. Elige un presupuesto, número par de partidas y semilla. Para aislar la red, mantén idénticas la búsqueda y la evaluación base.
2. En Arena → Match comienza con Validation. Se ofrecen Quick de 40 partidas, Standard de 200 y Deep de 1.000, además de cantidades pares. Las pruebas pequeñas diagnostican el comportamiento. Las casillas shortlist sustituyen la búsqueda por la política histórica de siete alternativas y todas sus respuestas, con el evaluador seleccionado. Su presupuesto es propio y se desactiva en promoción.
3. Usa Promotion solo con una generación guardada y el campeón activo. Para una auditoría final registra de antemano un candidato y una semilla nueva de Independent audit. No se puede repetir la misma semilla de auditoría completada en el archivo de la pantalla. Los experimentos por terminal tienen archivo independiente. Anota sus semillas para no usarlas como evidencia nueva.
4. Guarda JSON y PGN. Cada partida del informe incluye su índice, familia, posición de inicio, jugadas, nodos, suma de profundidad y duración. El JSON conserva también los modelos y el presupuesto.

## Datos separados

Los grupos train, validation, promotion y audit tienen pares de primeras jugadas distintos en `src/engine/arena.ts`. Un generador con semilla añade seis medias jugadas legales con filtros simples. Se intercambian colores en la misma posición. El conjunto de validación sirve para ajuste y diagnóstico. El de promoción interviene en la elección del campeón. El de auditoría no debe convertirse en objetivo de ajuste. La separación por prefijo no excluye transposiciones posteriores. Varias aperturas de una misma familia pueden estar correlacionadas.

## Puntuación

Los contadores W, D, L y capped se expresan desde A, incluso en las partidas truncadas del registro global. Cada victoria vale 1, las tablas reglamentarias 0,5 y la derrota 0. Si falta un color, se corta una partida o se repite una posición inicial ya admitida, la pareja no contribuye al promedio. Una partida de Arena alcanza el límite tras 300 medias jugadas de juego libre. Los experimentos de terminal indican su propio límite. PGN utiliza * para las truncadas.

Cada par recibe 100 × (puntos de A en los dos colores) / 2. Se informa la media de los pares admisibles. El intervalo descriptivo de 95 % usa percentiles de 2.000 remuestreos con reemplazo de pares completos. El contraste bilateral exacto de signos condiciona a los pares que no empatan. Las dos estadísticas contrastan propiedades distintas. Un intervalo por encima del 50 % puede coexistir con un contraste inconcluso. Las aperturas filtradas y la correlación entre familias limitan cualquier extrapolación.

## Promoción predefinida

La interfaz exige de 200 a 1.000 partidas, profundidad máxima al menos dos y 1.200 nodos o más, sin política histórica. El candidato juega contra el campeón congelado con idénticos límites. Si se detecta un cambio de rival, se conserva el campeón. Cada intento k se registra antes del duelo, incluso si se interrumpe. El umbral para el contraste es `α_k = 0,05 / (k(k+1))`, con suma de la serie igual a 0,05. Esta protección depende de la validez de los contrastes y de conservar el historial del perfil.

- Se necesita el número completo de parejas únicas, sin ninguna truncada.
- Para aprobar se exige límite inferior mayor que 50 %, más pares ganados que perdidos y p ≤ α_k.
- Para rechazar por evidencia se aplica el criterio simétrico. El resto es inconcluso.
- Las generaciones previas permanecen en Archive. Una importación crea un candidato. Solo puede activarse un modelo con una promoción registrada para sus pesos o el campeón protegido v1.

El benchmark histórico de Training conserva su puntuación antigua de medio punto para cortes y su propio filtro. No mezcles esos resultados con Arena. Ningún filtro evita por completo las regresiones fuera de su distribución. La evidencia actual es insuficiente para asignar un Elo o declarar fuerza competitiva en partidas reales.
