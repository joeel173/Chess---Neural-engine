# Cuaderno de experimentos · 19 de diciembre de 2026

Se utilizó el equipo descrito en ARCHITECTURE.md. Las pruebas se ejecutaron fuera del perfil de juego. Los tiempos son de pared en esta máquina, con carga variable. No atribuir diferencias de tiempo entre ensayos distintos a una sola optimización.

## Referencia y corrección

Antes de editar pasaron 17 pruebas en 6,06 s. Al corregir el ensayo de 50 partidas para comparar el candidato en vez del campeón original congelado se obtuvieron 4 victorias, 5 derrotas y 31 tablas de 40, 48,75 % y p = 1. La prueba antigua confundía el objeto actualizado con el usado en Play. Esta referencia es específica del algoritmo anterior.

## Movimiento y búsqueda

PERFT inicial dio exactamente 20, 400, 8.902, 197.281 y 4.865.609 hasta profundidad cinco. También se compararon movimientos legales, posición, material y hash con chess.js en secuencias con semilla y casos especiales. El ensayo de quiescencia rechaza la ganancia aparente de un peón defendido por una torre.

En 500 posiciones iguales ambas rutas enumeraron un total de 11.364 movimientos. Mediana de cinco rondas tras una de calentamiento, 9,48 ms para códigos de movimiento del núcleo y 1.816,34 ms para objetos detallados con notación de chess.js. Los productos de salida tienen costes diferentes. No interpretar este cociente como aceleración de una partida o de toda la aplicación.

En `8/8/2k5/8/4P3/4K3/8/7R w - - 0 1` las tres variantes de profundidad cuatro dieron +724 cp y la línea h1h7 c6c5 e4e5 c5d5. Cada medición agrupa cinco ejecuciones.

| Configuración | Nodos | Mediana ms |
| --- | ---: | ---: |
| Sin orden y sin tabla | 10.299 | 164,78 |
| Con orden y sin tabla | 4.701 | 67,82 |
| Orden y tabla | 4.224 | 65,19 |

El ahorro de nodos en este final es reproducible. Las cifras no predicen el ahorro en aperturas. Las variantes de mate verificadas incluyen d8h4, e6f7 h8h7 d2h2 y f2e2 h1g1 e3f3 g1h1 e2g2. Las pruebas exigen la distancia correspondiente.

## Comparación de redes

`experiments/performance.json` contiene una tanda de 20 partidas clásicas, semilla 410 y 1.451 posiciones, hasta tres épocas. La inferencia incluye las características clásicas en las mismas 500 posiciones.

| Red | Parámetros | Pérdida inicial → retenida | Ajuste ms | 500 inferencias ms |
| --- | ---: | --- | ---: | ---: |
| Características | 2.112 | 0,09418 → 0,08402 | 240,03 | 13,57 |
| Espacial | 24.800 | 0,09414 → 0,09233 | 1.229,91 | 57,89 |

Se dejó la primera como predeterminada por rendimiento y pérdida en esta prueba pequeña. La versión espacial no cuenta todavía con acumuladores. No se demostró superioridad general de una arquitectura.

## Entrenamiento de Research-731

Se generaron 1.000 partidas con la política clásica contra sí misma y exploración, semilla 731, máximo 160 medias jugadas, profundidad uno, 300 nodos y quietud desactivada. Es una prueba de generación y ajuste en un proceso, diferente del entrenamiento por lotes de Arena. Hubo 443 victorias de A, 414 de B, 112 tablas y 31 cortes. La política simétrica implica que ese reparto no compara la fuerza de dos modelos.

Se obtuvieron 61.828 posiciones. Tras deduplicar quedaron 43.105 para aprendizaje y 10.457 para validación por parejas. La generación tardó 59,10 s y la generación más el ajuste 67,05 s, equivalentes a 16,92 y 14,91 partidas/s respectivamente. El segundo tiempo excluye la escritura del informe, el duelo y la interfaz. Tres épocas retuvieron 4.044 pasos. La pérdida de validación bajó de 0,060742 a 0,044023.

Los pesos están en `Modelos/Research-731.json`. SHA-256 de la red serializada con JSON.stringify, `39fc7472261c6186ae0137d002f9854cc0afa7100625598ab9b562721c96588b`. La interfaz permite importarla como candidata. Este artefacto conserva la receta del ensayo, no toda la memoria de experiencias de una sesión interactiva.

## Resultados de juego del mismo candidato congelado

Todos los resultados son puntos porcentuales desde el candidato. G, T, P y C son victorias, tablas, derrotas y cortes. El intervalo se obtiene por parejas. Las partidas de estos ensayos usan un límite de 240 medias jugadas. Las cuatro primeras filas usan profundidad uno, sin quietud, y 300 nodos.

| Rival y semilla de aperturas | G/T/P/C | Pares | Puntos | IC 95 % | p bilateral |
| --- | --- | ---: | ---: | --- | ---: |
| Clásico, validación 1459 | 23/7/10/0 | 20 | 66,25 % | 52,50–78,75 % | 0,0923 |
| Misma red sin entrenar, auditoría 9317 | 133/27/40/0 | 100 | 73,25 % | 67,75–78,25 % | 1,38 × 10⁻⁹ |
| Clásico, auditoría 9318 | 145/27/28/0 | 100 | 79,25 % | 74,50–84,00 % | 2,80 × 10⁻¹⁶ |
| Evaluador original v1 con búsqueda común, auditoría 9319 | 107/59/34/0 | 100 | 68,25 % | 63,50–72,75 % | 4,27 × 10⁻¹¹ |
| Red sin entrenar, 13671, quietud y 1.200 nodos | 12/5/22/1 | 19 | 38,16 % | 27,63–48,68 % | 0,0391 |
| Red sin entrenar, 13671, quietud y 6.000 nodos | 4/3/32/1 | 19 | 14,47 % | 6,58–23,68 % | 0,000061 |

Los tres duelos de 200 usaron 300 aperturas distintas en conjunto. La red de control de 9317 se inicializó con la misma semilla de pesos 731. El motor y el presupuesto fueron iguales en ambos bandos. La última pareja de ensayos usó las mismas 20 aperturas entre sí, distintas de las primeras pruebas. Es una exploración de sensibilidad, no dos auditorías independientes. Se autorizó profundidad dos con quietud y la profundidad media completa fue 1,099 y 1,832, respectivamente. En cada ensayo se excluyó el par con una partida truncada. El porcentaje por tanto no sale de dividir directamente los puntos por 40.

**Conclusión limitada**. El aprendizaje mejoró el rendimiento en los duelos superficiales medidos, pero hay evidencia de degradación con otra búsqueda. Ninguno era una promoción de Arena. El experimento no acredita una mejora sobre el campeón real ni sobre un motor externo.

Una hipótesis es que el objetivo de búsqueda superficial enseña correcciones que pierden valor al resolver recapturas de forma explícita. Otra es que el residual altera decisiones casi equilibradas. En el análisis posterior de 100 inicios de 9317, su magnitud media subió de 0,31 a 52,69 cp. La red entrenada invirtió el signo de la base en 38 posiciones. Ninguna corrección alcanzó 190 cp en esos inicios. Esto descarta la saturación extrema en esa muestra y no determina la causa. Hay que separar el efecto de quietud, aperturas, límite de nodos y distribución de entrenamiento.

## Ablaciones tácticas

En los 12 motivos compuestos se midió la coincidencia del primer movimiento con las respuestas previstas. A obtuvo 8/12 con búsqueda y evaluador antiguos. B obtuvo 11/12 con el evaluador original y nueva búsqueda. C obtuvo 7/12 con Research-731 y una adaptación de la política antigua de siete movimientos. D obtuvo 12/12 con Research-731 y la búsqueda nueva. El clásico sin red con la búsqueda nueva también obtuvo 12/12.

C reproduce la forma de la política antigua sobre el tablero nuevo con otro orden de desempate y escalas. Los presupuestos de los dos métodos de búsqueda no están igualados. La suite es muy pequeña y se usó durante el desarrollo. En la clavada de e7 tanto torre como alfil pueden capturar y quedan defendidos. Se corrigió la clave para admitir ambas capturas antes del ensayo. La suite de la interfaz exige además la distancia en los tres mates. Los otros motivos son claves pedagógicas compuestas, sin certificación externa de unicidad. No atribuir el salto táctico a la red.

## Reproducir sin tocar el perfil

Desde la raíz con Node en PATH. Los ensayos escriben informes en experiments. Si se desea conservar los informes originales intactos, usar una copia separada del proyecto. El script de auditoría omite resultados existentes por semilla. Para regenerarlos usa una copia nueva que solo contenga el código de los ensayos y las dependencias, sin los JSON de salida, y ejecuta primero engine.test.ts.

```powershell
$vitest = 'node_modules/vitest/vitest.mjs'
$cfg = 'experiments/config.ts'
node.exe $vitest run --config $cfg experiments/engine.test.ts --reporter=verbose --disableConsoleIntercept
node.exe scripts/research-model.mjs
node.exe $vitest run --config $cfg experiments/audit.test.ts
node.exe $vitest run --config $cfg experiments/performance.test.ts
node.exe $vitest run --config experiments/depth/config.ts
node.exe $vitest run --config $cfg experiments/deeper.test.ts
node.exe $vitest run --config experiments/depth/high-config.ts
node.exe $vitest run --config $cfg experiments/higher.test.ts
node.exe $vitest run --config $cfg experiments/calibration.test.ts
node.exe $vitest run --config $cfg experiments/protocol.test.ts
```

Los archivos smoke, diagnostic, audit-9317 a audit-9319, performance, calibration y depth/*.json permiten revisar las cifras. Los duelos guardan PGN y movimientos. La prueba de 1.200 nodos y la de 6.000 usan la versión con respaldo de raíz parcial si se agota el presupuesto.

## Aplicación

La compilación de producción pasó. Vite avisó de dos directivas use client de lucide-react. Las 32 pruebas en src y las dos de protocolo pasaron. También se probaron controles, ambos resultados de mate, continuidad de v1, partidas, pausa, reanudación, historial local, detección de alteración del modelo, descargas, importación de Research-731 y navegación de Arena. Las cuatro resoluciones revisadas son 1280 × 720, 1366 × 768, 1536 × 864 y 1920 × 1080.

Chrome con uno y tres trabajadores reprodujo las mismas jugadas de control y los mismos hashes de lote y red con semilla 42. Al lanzar desde el escritorio la copia Electron de QA, diez partidas produjeron 639 posiciones, 368 de ajuste y 212 de validación, 60 pasos retenidos y pérdida 0,029169 → 0,028630. En esa prueba Balanced se observaron 18,24 partidas/s brutas y 11,97 incluyendo ajuste y persistencia, una sola tanda corta. Los hashes de la red de Chrome y de Electron difirieron pese a coincidir estas métricas impresas. No asumir identidad de bits entre motores JavaScript. Repetir con la misma versión y comparar pesos con tolerancia numérica antes de diagnosticar la causa.

El lanzamiento directo de Electron desde la terminal restringida terminó con 0x80000003 antes del informe. Se confirmó la apertura real desde Windows de `release/QA/ChessQA.exe`, que añade --verify-chess y comparte el contenido empaquetado. Se comprobó el entrenamiento, guardado y cierre en la ventana nativa. El ejecutable personal no se abrió para evitar modificar el perfil.
